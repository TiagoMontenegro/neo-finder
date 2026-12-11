'use strict';
const cfg = window.NEO_FINDER || {};
const $ = id => document.getElementById(id);
const endpoint = /^https:\/\/formspree\.io\/f\/[A-Za-z0-9]+$/.test(cfg.endpoint || '') ? cfg.endpoint : '';
$('owner').textContent = cfg.owner || 'proprietário';
$('item-title').textContent = (cfg.item || 'objeto').toLocaleLowerCase('pt-BR');
$('item-id').textContent = cfg.id || 'NF-0001';
$('demo').hidden = Boolean(endpoint);
let position = null, requestVersion = 0;
const locate = $('locate'), remove = $('remove-location'), locStatus = $('location-status'), form = $('finder'), send = $('send');
send.disabled = false;
function resetLocation() {
 requestVersion++; position=null; locate.disabled=false; remove.hidden=true;
 locStatus.textContent='Nenhuma localização adicionada.';
}
remove.addEventListener('click',resetLocation);
locate.addEventListener('click',()=>{
 if(!window.isSecureContext || !navigator.geolocation){locStatus.textContent='Localização indisponível. Abra a página via HTTPS ou escreva o local na mensagem.';return;}
 const current=++requestVersion;position=null;locate.disabled=true;remove.hidden=false;
 locStatus.textContent='Aguardando autorização e localização...';
 navigator.geolocation.getCurrentPosition(p=>{
  if(current!==requestVersion)return;
  position={lat:p.coords.latitude.toFixed(5),lon:p.coords.longitude.toFixed(5),accuracy:Math.round(p.coords.accuracy)};
  locStatus.textContent='Localização adicionada: '+position.lat+', '+position.lon+' (precisão estimada: '+position.accuracy+' m). Será enviada somente se você confirmar.';
  locate.disabled=false;remove.hidden=false;
 },e=>{
  if(current!==requestVersion)return;
  position=null;locate.disabled=false;remove.hidden=true;
  locStatus.textContent=e.code===1?'Permissão não concedida. Você pode enviar o aviso mesmo assim.':'Não foi possível obter a localização. Escreva o local na mensagem ou tente novamente.';
 },{enableHighAccuracy:true,timeout:15000,maximumAge:0});
});
function report(text,error=false){const r=$('result');r.textContent=text;r.classList.toggle('error',error);r.focus();}
form.addEventListener('submit',async e=>{
 e.preventDefault();
 if(!form.reportValidity()||!$('consent').checked)return;
 if(!$('message').value.trim()){report('Informe onde está o objeto.',true);return;}
 if(locate.disabled){report('Aguarde a localização ou remova-a antes de enviar.',true);return;}
 if(!endpoint){report('Teste concluído! Nenhum dado foi enviado. Configure o Formspree para ativar os e-mails.');return;}
 const payload=new FormData();
 payload.append('_subject','Neo Finder | Objeto encontrado: '+(cfg.id||'NF-0001'));
 payload.append('objeto',cfg.item||'Objeto');payload.append('identificador',cfg.id||'NF-0001');
 payload.append('mensagem',$('message').value.trim());
 if($('name').value.trim())payload.append('nome',$('name').value.trim());
 if($('contact').value.trim())payload.append('contato',$('contact').value.trim());
 if(position){payload.append('localizacao_autorizada',position.lat+', '+position.lon);payload.append('precisao_estimada_m',String(position.accuracy));payload.append('mapa','https://www.google.com/maps?q='+position.lat+','+position.lon);}
 payload.append('consentimento','Confirmado voluntariamente');
 const fields=Array.from(form.querySelectorAll('input,textarea,button'));
 fields.forEach(x=>x.disabled=true);send.textContent='Enviando...';
 try{
 const response=await fetch(endpoint,{method:'POST',body:payload,headers:{Accept:'application/json'},credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
 if(!response.ok)throw Error('failed');
 form.reset();resetLocation();report('Aviso recebido pelo serviço de formulário. Obrigado por ajudar!');
 }catch(err){report('Não foi possível confirmar o envio. Verifique a conexão e tente novamente.',true);}
 finally{fields.forEach(x=>x.disabled=false);send.textContent='Enviar aviso ao proprietário';}
});