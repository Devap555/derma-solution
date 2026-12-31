import express from 'express'
import session from 'express-session'
import MongoStore from 'connect-mongo'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { randomUUID, timingSafeEqual } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { contactTopics, allowedStatuses, rolePermissions } from '../src/domain.ts'
import { cartLines } from '../src/shared.ts'
import { hashPassword, initialState, projection, requireValue, sanitizeUser, updateState } from './catalog.mjs'

const limit = max => rateLimit({windowMs: 15 * 60_000, limit: max, standardHeaders: 'draft-7', legacyHeaders: false, message: {error:'Too many requests. Please try again later.'}})
const audit = (actor, action) => ({ id:randomUUID(), actor, action, at:new Date().toISOString() })
const sessionAction = (req, name) => new Promise((resolve, reject) => req.session[name](error => error ? reject(error) : resolve()))

export async function createApp({ client, dbName, demo=false, secret, email, password, secure=false }) {
  const db = client.db(dbName)
  const cms = db.collection('catalogue')
  const orders = db.collection('inquiries')
  await orders.createIndex({id:1},{unique:true})
  await orders.createIndex({createdAt:-1})
  const existing = await cms.findOne({_id:'main'},{projection:{demo:1}})
  if (!existing) {
    const state = await initialState(demo, email, password)
    await cms.updateOne({_id:'main'},{$setOnInsert:{state,revision:1,demo}},{upsert:true})
  }
  requireValue((await cms.findOne({_id:'main'},{projection:{demo:1}})).demo === demo, 'Use a separate database for demo data.')
  const app = express()
  if(secure) app.set('trust proxy',1)
  app.disable('x-powered-by')
  app.use(helmet({contentSecurityPolicy:{directives:{'img-src':["'self'",'data:','https:'], 'upgrade-insecure-requests':secure ? [] : null}},strictTransportSecurity:secure}))
  const api = express.Router()
  app.use('/api',api)
  api.use((req,res,next)=>{
    res.set('Cache-Control','no-store')
    if (!['GET','HEAD'].includes(req.method) && (!req.is('application/json') || req.get('x-derma-request') !== '1' || req.get('sec-fetch-site') === 'cross-site')) {
      return res.status(403).json({error:'Use the storefront to submit this request.'})
    }
    next()
  })
  api.get('/health',async (_req,res)=>{await db.command({ping:1});res.json({status:'ok',database:'connected'})})
  api.use(express.json({limit:'10mb'}))
  api.use(session({
    name: 'derma.sid', secret, store: MongoStore.create({client, dbName, collectionName:'sessions'}),
    cookie:{httpOnly:true, secure, sameSite:'lax',maxAge:8*3600_000}, resave:false, saveUninitialized:false,
  }))
  api.use(async(req,res,next)=>{
    const doc = await cms.findOne({_id:'main'})
    const user = req.session.userId && doc.state.team.find(u=>u.id===req.session.userId && u.active && u.salt===req.session.credential)
    res.locals = {doc, user:user || null}
    next()
  })
  const staff = permission => (req,res,next) => {
    const {user}=res.locals
    requireValue(user,'Sign in to continue.',401)
    requireValue(rolePermissions[user.role].includes(permission),'Access denied.',403)
    next()
  }
  async function snapshot(res) {
    const {doc,user}=res.locals
    const state=projection(doc.state,user)
    if (user && rolePermissions[user.role].includes('orders')) state.orders=await orders.find({},{projection:{_id:0}}).sort({createdAt:-1}).toArray()
    return res.json({state, user:user ? sanitizeUser(user) : null, revision:doc.revision, demo})
  }

  api.get('/state',(_req,res)=>snapshot(res))
  api.get('/products',(_req,res)=>res.json(projection(res.locals.doc.state,null).products))
  api.get('/companies',(_req,res)=>res.json(projection(res.locals.doc.state,null).companies))
  api.get('/categories',(_req,res)=>res.json(projection(res.locals.doc.state,null).categories))
  api.post('/login',limit(30),async(req,res)=>{
    const { email, password }=req.body
    requireValue(typeof email === 'string' && typeof password === 'string' && password.length <= 1024)
    const user=res.locals.doc.state.team.find(u=>u.email===email.trim().toLowerCase() && u.active)
    const digest=await hashPassword(password,user?.salt ?? randomUUID())
    requireValue(user && timingSafeEqual(digest,Buffer.from(user.verifier,'hex')), 'Incorrect email or password.',401)
    await sessionAction(req,'regenerate')
    req.session.userId=user.id
    req.session.credential=user.salt
    await sessionAction(req,'save')
    res.locals.user=user
    return snapshot(res)
  })
  api.post('/logout',async(req,res)=>{
    await sessionAction(req,'destroy')
    res.clearCookie('derma.sid')
    res.locals.user=null
    return snapshot(res)
  })
  api.patch('/admin/:area',staff('overview'),async(req,res)=>{
    const {user,doc}=res.locals
    const {changes,action,revision}=req.body
    requireValue(typeof action==='string' && action.length<=500)
    requireValue(revision===doc.revision,'Data changed. Review the latest values and save again.',409)
    const state=updateState(doc.state,user,req.params.area,changes,demo)
    state.audit=[audit(user.name,action),...doc.state.audit].slice(0,1000)
    requireValue(Buffer.byteLength(JSON.stringify(state))<13*1024*1024,'Media storage limit reached. Use smaller images or hosted URLs.',413)
    const updated=await cms.findOneAndUpdate({_id:'main',revision},{$set:{state},$inc:{revision:1}},{returnDocument:'after'})
    requireValue(updated,'Data changed. Reload and retry.',409)
    res.locals.doc=updated
    res.locals.user=state.team.find(u=>u.id===user.id)
    if(res.locals.user.salt!==user.salt) req.session.credential=res.locals.user.salt
    return snapshot(res)
  })

  api.post('/contact',limit(15),async(req,res)=>{
    const details={}
    for(const [key,max] of Object.entries({organization:140,contact:100,phone:30,email:254,topic:60,message:2000})){
      const value=req.body?.[key]
      requireValue(typeof value==='string' && value.length<=max && (value.trim() || key==='email'),'Check your contact details and message.')
      details[key]=value.trim()
    }
    const {organization,contact,phone,email,topic,message}=details
    requireValue(contactTopics.includes(topic),'Select an inquiry topic.')
    requireValue(/^[0-9+() -]+$/.test(phone) && /^\d{7,15}$/.test(phone.replace(/\D/g,'')),'Enter a valid phone number.')
    requireValue(!email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),'Enter a valid email address.')
    const id='MSG-'+randomUUID().slice(0,12).toUpperCase()
    await orders.insertOne({
      id,status:'New',createdAt:new Date().toISOString(),inquiry:{email,topic,message},
      contact:{organization,contact,phone,city:'',license:''},items:[],currency:res.locals.doc.state.settings.currency,taxPercent:0,notes:'',
    })
    await cms.updateOne({_id:'main'},{$push:{'state.audit':{$each:[audit('Storefront','Received message '+id)],$position:0,$slice:1000}}})
    res.status(201).json({id})
  })

  api.post('/orders',limit(40),async(req,res)=>{
    const {doc}=res.locals
    const {bag,contact,revision}=req.body
    requireValue(revision===doc.revision,'Catalogue changed. Please review your cart again.',409)
    requireValue(bag && typeof bag==='object' && !Array.isArray(bag) && contact && typeof contact==='object')
    const details={}
    for(const [key,max] of Object.entries({organization:140,contact:100,phone:30,city:90,license:80})){
      const value=contact[key]??''
      requireValue(typeof value==='string' && value.length<=max && (value.trim()||key==='license'),'Check your business details.')
      details[key]=value.trim()
    }
    requireValue(/^[0-9+() -]+$/.test(details.phone) && details.phone.replace(/\D/g,'').length>=7,'Enter a valid phone number.')
    const items=cartLines(doc.state,bag)
    requireValue(items.length && items.length===Object.keys(bag).length && items.every(item=>{
      const product=doc.state.products.find(p=>p.id===item.productId)
      return (product.inStock || product.availabilityPending) && Number.isInteger(bag[item.productId]) && bag[item.productId]===item.quantity
    }), 'Check product quantities and availability.')
    const order={id:'DS-'+randomUUID().slice(0,8).toUpperCase(),status:'New',createdAt:new Date().toISOString(),
      contact:details,items,currency:doc.state.settings.currency,taxPercent:doc.state.settings.taxPercent,notes:''}
    await orders.insertOne({...order})
    await cms.updateOne({_id:'main'},{$push:{'state.audit':{$each:[audit('Storefront','Received quote '+order.id)],$position:0,$slice:1000}}})
    res.status(201).json(order)
  })
  api.get('/orders',staff('orders'),async(_req,res)=>res.json(await orders.find({},{projection:{_id:0}}).sort({createdAt:-1}).toArray()))
  api.patch('/orders/:id',staff('orders'),async(req,res)=>{
    const {status,notes,previous}=req.body
    const order=await orders.findOne({id:req.params.id})
    requireValue(order,'Unknown order.',404)
    requireValue(order.status===previous && (!order.inquiry || ['New','Closed'].includes(status)) && allowedStatuses[order.status].includes(status) && typeof notes==='string' && notes.length<=5000,'Check the current status and notes.',409)
    const saved=await orders.updateOne({_id:order._id,status:order.status,notes:order.notes},{$set:{status,notes}})
    requireValue(saved.matchedCount,'Order changed. Please reload.',409)
    res.locals.doc=await cms.findOneAndUpdate({_id:'main'},{$push:{'state.audit':{$each:[audit(res.locals.user.name,'Updated inquiry '+order.id+' · '+status)],$position:0,$slice:1000}}},{returnDocument:'after'})
    return snapshot(res)
  })
  api.use((_req,res)=>res.status(404).json({error:'Unknown API route.'}))
  app.use(express.static(resolve('dist'), {index:false,redirect:false}))
  app.get(['/', '/products','/ebook','/contact','/medicine-guide','/admin','/admin/*path'],async(_req,res)=>{
    const html=await readFile('dist/index.html','utf8')
    res.set('Cache-Control','no-cache').type('html').send(html.replace('<head>','<head><meta name="derma-api" content="/api">'))
  })
  app.use((err,_req,res,_next)=>{
    const status = err.status || 500
    if (status>=500) console.error('Request failed:',err.name,err.code)
    res.status(status).json({error:status>=500?'Unable to process the request. Please retry.':err.type==='entity.parse.failed'?'Invalid JSON.':err.message})
  })
  return app
}
