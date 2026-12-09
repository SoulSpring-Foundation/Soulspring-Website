const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const ready=env=>Boolean(env.RESEND_API_KEY&&env.TURNSTILE_SITE_KEY&&env.TURNSTILE_SECRET_KEY);
const readField=(data,key,max)=>{const s=data.get(key);if(typeof s!=='string'||s.length>max)return '';return s.trim();};
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(url.pathname==='/api/form-config'){
  if(request.method!=='GET')return json({error:'Method not allowed'},405);
  return json(ready(env)?{enabled:true,siteKey:env.TURNSTILE_SITE_KEY}:{enabled:false});
 }
 if(url.pathname!=='/api/contact'){
  if(url.pathname.startsWith('/api/'))return json({error:'Not found'},404);
  return env.ASSETS.fetch(request);
 }
 if(request.method!=='POST')return json({error:'Method not allowed'},405);
 if(!ready(env))return json({error:'Submissions are not available yet.'},503);
 if(request.headers.get('Origin')!==url.origin)return json({error:'Invalid request origin.'},403);
 if(!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded'))return json({error:'Unsupported submission format.'},415);
 // Bound streamed body size, including when Content-Length is unavailable.
 const max=24000;const reader=request.body?.getReader();if(!reader)return json({error:'Empty request.'},400);
 const decoder=new TextDecoder();let bytes=0,raw='';try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>max){await reader.cancel();return json({error:'Submission too large.'},413);}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}catch{return json({error:'Invalid request.'},400);}
 const data=new URLSearchParams(raw);
 const kind=readField(data,'form_kind',20),name=readField(data,'name',100),email=readField(data,'email',190),message=readField(data,'message',4000),interest=readField(data,'interest',100),token=readField(data,'cf-turnstile-response',2048);
 if(data.get('website'))return json({error:'Invalid submission.'},400);
 if(!['contact','volunteer'].includes(kind)||!name||!message||!token||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||/[\r\n]/.test(email+name))return json({error:'Please check your details and complete the security check.'},400);
 try{
  const verify=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET_KEY,response:token})});
  if(!verify.ok)return json({error:'Security check unavailable. Try again.'},503);
  const result=await verify.json();if(!result.success||result.hostname!==url.hostname||result.action!=='soulspring_form')return json({error:'Security check failed. Please try again.'},403);
  const delivery=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${env.RESEND_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({to:['wazihatanzim14@gmail.com'],from:'SoulSpring <zeroprofit@openrockets.com>',reply_to:email,subject:kind==='volunteer'?'SoulSpring volunteer interest':'SoulSpring website contact',text:`Name: ${name}\nEmail: ${email}\nInterest: ${interest||'Not specified'}\nAge acknowledgement: ${data.get('age_confirm')==='1'?'Yes':'Not selected'}\n\n${message}`})});
  if(!delivery.ok){console.warn('SoulSpring email delivery rejected',{status:delivery.status});return json({error:'The form could not send right now. Please try again later.'},503);}
  const receipt=await delivery.json();if(typeof receipt.id!=='string'||!receipt.id){console.warn('SoulSpring email delivery returned no ID');return json({error:'The form could not send right now. Please try again later.'},503);}
  return json({success:true,message:'Your message has been submitted. Thank you for reaching out.'});
 }catch{console.warn('SoulSpring form provider request failed');return json({error:'The form could not send right now. Please try again later.'},503);}
}};
