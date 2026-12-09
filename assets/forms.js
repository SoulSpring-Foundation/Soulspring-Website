(async()=>{
 const form=document.querySelector('form[action="/api/contact"]');if(!form)return;
 const status=document.querySelector('[data-form-status]'),button=form.querySelector('button[type="submit"]'),mount=form.querySelector('[data-turnstile]');
 const say=(message,error=false)=>{status.textContent=message;status.className='notice '+(error?'error':'');};
 let widget;
 try{
  const r=await fetch('/api/form-config',{cache:'no-store'}),config=await r.json();
  if(!r.ok||!config.enabled){say('Online submissions are not available yet. Please check back later.');return;}
  const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;
  await new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=reject;document.head.append(script);});
  widget=window.turnstile.render(mount,{sitekey:config.siteKey,action:'soulspring_form',callback:()=>{button.disabled=false;say('Ready to submit.');},'expired-callback':()=>{button.disabled=true;say('Please complete the security check again.');},'error-callback':()=>{button.disabled=true;say('Security check unavailable.',true);}});
  say('Complete the security check to submit your message.');
  form.addEventListener('submit',async e=>{e.preventDefault();if(button.disabled)return;button.disabled=true;try{const response=await fetch(form.action,{method:'POST',body:new URLSearchParams(new FormData(form))});const result=await response.json();say(result.message||result.error||'Unable to submit.',!response.ok);if(response.ok&&result.success)form.reset();}catch{say('Unable to submit. Please try again.',true);}finally{window.turnstile.reset(widget);}});
 }catch{say('Online submissions are currently unavailable.',true);}
})();
