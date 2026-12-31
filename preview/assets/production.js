/* Loaded only by the production build. The separate design preview stays read-only. */
(()=>{
'use strict';
window.UWFL_LIVE=true;
const copy={
 preview:['Na inzenden beoordeelt het UWFL-team je bijdrage.','The UWFL team reviews your contribution after submission.','Das UWFL-Team prüft deinen Beitrag nach dem Absenden.','L’équipe UWFL examine votre contribution après l’envoi.','El equipo UWFL revisa tu contribución después del envío.','Il team UWFL verifica il tuo contributo dopo l’invio.'],
 checkPreview:['Versturen ter beoordeling','Submit for review','Zur Prüfung senden','Envoyer pour validation','Enviar para revisión','Invia per la verifica'],
 previewMessage:['Versturen','Send','Senden','Envoyer','Enviar','Invia'],
 uploadPreview:['Gebruik je deelnemersnummer en het e-mailadres van je aanmelding. Je paneel wordt pas zichtbaar na goedkeuring.','Use your participant number and registration email. Your panel becomes visible only after approval.','Verwende deine Teilnehmernummer und Anmelde-E-Mail. Dein Paneel wird erst nach Freigabe sichtbar.','Utilisez votre numéro de participant et votre e-mail d’inscription. Le panneau devient visible après validation.','Usa tu número de participante y correo de registro. El panel será visible tras su aprobación.','Usa il numero di partecipante e l’e-mail di iscrizione. Il pannello sarà visibile dopo l’approvazione.'],
 liveSaved:['Je inzending is ontvangen','Your submission has been received','Dein Beitrag ist eingegangen','Votre envoi a été reçu','Hemos recibido tu envío','Il tuo invio è stato ricevuto'],
 liveReview:['Het UWFL-team beoordeelt je inzending. Je gegevens en afbeeldingen verschijnen pas na goedkeuring.','The UWFL team will review your submission. Your profile and images appear only after approval.','Das UWFL-Team prüft deinen Beitrag. Profil und Bilder erscheinen erst nach Freigabe.','L’équipe UWFL examinera votre envoi. Votre profil et vos images apparaîtront après validation.','El equipo UWFL revisará tu envío. Tu perfil e imágenes aparecerán tras su aprobación.','Il team UWFL verificherà il tuo invio. Profilo e immagini appariranno dopo l’approvazione.'],
 liveContact:['Je bericht staat bij het UWFL-team. Het is privé en verschijnt niet op de website.','Your message is with the UWFL team. It is private and will not appear on the website.','Deine Nachricht ist beim UWFL-Team. Sie bleibt privat und erscheint nicht auf der Website.','Votre message est transmis à l’équipe UWFL. Il reste privé et ne paraîtra pas sur le site.','Tu mensaje está en manos del equipo UWFL. Es privado y no aparecerá en la web.','Il tuo messaggio è al team UWFL. È privato e non apparirà sul sito.'],
 liveSending:['Bezig met versturen…','Sending…','Wird gesendet…','Envoi en cours…','Enviando…','Invio in corso…'],
 liveError:['Versturen kon niet worden bevestigd. Je ingevulde gegevens staan er nog. Probeer opnieuw; dezelfde inzending wordt niet dubbel opgeslagen.','Submission could not be confirmed. Your details are still here. Try again; the same submission will not be saved twice.','Das Senden konnte nicht bestätigt werden. Deine Angaben sind noch da. Versuche es erneut; derselbe Beitrag wird nicht doppelt gespeichert.','L’envoi n’a pas pu être confirmé. Vos données sont conservées ici. Réessayez ; le même envoi ne sera pas enregistré deux fois.','No se pudo confirmar el envío. Tus datos siguen aquí. Inténtalo de nuevo; el mismo envío no se guardará dos veces.','L’invio non è stato confermato. I dati sono ancora qui. Riprova; lo stesso invio non verrà salvato due volte.'],
 liveCredentials:['De combinatie van deelnemersnummer en e-mailadres klopt niet. Controleer je bevestigingsmail of neem contact op.','The participant number and email do not match. Check your confirmation email or contact us.','Teilnehmernummer und E-Mail stimmen nicht überein. Prüfe deine Bestätigung oder kontaktiere uns.','Le numéro et l’e-mail ne correspondent pas. Vérifiez votre confirmation ou contactez-nous.','El número y el correo no coinciden. Revisa tu confirmación o contáctanos.','Numero ed e-mail non corrispondono. Controlla la conferma o contattaci.'],
 liveInvalid:['Controleer je gegevens en verplichte foto of logo. Gebruik bij een website het volledige https://-adres.','Check your details and required photo or logo. Use a full https:// address for a website.','Prüfe deine Angaben und das erforderliche Foto oder Logo. Gib Websites vollständig mit https:// an.','Vérifiez vos données et la photo ou le logo obligatoire. Utilisez une adresse de site complète avec https://.','Revisa tus datos y la foto o logo obligatorio. Usa una dirección web completa con https://.','Controlla i dati e la foto o il logo obbligatorio. Usa l’indirizzo web completo con https://.'],
 liveRate:['Even wachten: er zijn kort achter elkaar meerdere verzoeken gedaan. Probeer het over een minuut opnieuw.','Please wait: several requests were made in a short time. Try again in a minute.','Bitte warte: mehrere Anfragen in kurzer Zeit. Versuche es in einer Minute erneut.','Veuillez patienter : plusieurs demandes rapprochées. Réessayez dans une minute.','Espera un momento: se han hecho varias solicitudes seguidas. Reinténtalo en un minuto.','Attendi: sono state fatte più richieste ravvicinate. Riprova tra un minuto.'],
 liveCaptcha:['De beveiligingscontrole lukte niet. Ververs de pagina en probeer opnieuw.','The security check failed. Refresh the page and try again.','Die Sicherheitsprüfung ist fehlgeschlagen. Lade die Seite neu und versuche es erneut.','Le contrôle de sécurité a échoué. Actualisez la page et réessayez.','La comprobación de seguridad falló. Actualiza la página e inténtalo de nuevo.','Il controllo di sicurezza non è riuscito. Aggiorna la pagina e riprova.'],
 liveImages:['Kies maximaal acht foto’s, elk maximaal 25 MB.','Choose up to eight photos, each up to 25 MB.','Wähle bis zu acht Fotos mit jeweils höchstens 25 MB.','Choisissez jusqu’à huit photos de 25 Mo maximum chacune.','Elige hasta ocho fotos de un máximo de 25 MB cada una.','Scegli fino a otto foto da massimo 25 MB ciascuna.'],
 imageHint:["Kies een JPG-, PNG- of WebP-foto van maximaal 25 MB. HEIC werkt als je browser deze kan openen. Grote foto’s worden automatisch verkleind.", "Choose a JPG, PNG or WebP photo up to 25 MB. HEIC works if your browser can open it. Large photos are automatically reduced.", "Wähle ein JPG-, PNG- oder WebP-Foto bis 25 MB. HEIC funktioniert, wenn dein Browser es öffnen kann. Große Fotos werden automatisch verkleinert.", "Choisissez une photo JPG, PNG ou WebP de 25 Mo maximum. Le format HEIC fonctionne si votre navigateur peut l’ouvrir. Les grandes photos sont réduites automatiquement.", "Elige una foto JPG, PNG o WebP de hasta 25 MB. HEIC funciona si tu navegador puede abrirlo. Las fotos grandes se reducen automáticamente.", "Scegli una foto JPG, PNG o WebP fino a 25 MB. HEIC funziona se il browser riesce ad aprirlo. Le foto grandi vengono ridotte automaticamente."],
 imageError:["Kies een foto van maximaal 25 MB. Gebruik een JPG- of PNG-foto.", "Choose a photo up to 25 MB. Please use a JPG or PNG photo.", "Wähle ein Foto bis 25 MB. Bitte verwende ein JPG- oder PNG-Foto.", "Choisissez une photo de 25 Mo maximum. Veuillez utiliser une photo JPG ou PNG.", "Elige una foto de hasta 25 MB. Utiliza una foto JPG o PNG.", "Scegli una foto fino a 25 MB. Usa una foto JPG o PNG."],
 liveImageDecode:["Je browser kan deze foto niet openen. Gebruik een JPG- of PNG-foto.", "Your browser cannot open this photo. Please use a JPG or PNG photo.", "Dein Browser kann dieses Foto nicht öffnen. Bitte verwende ein JPG- oder PNG-Foto.", "Votre navigateur ne peut pas ouvrir cette photo. Veuillez utiliser une photo JPG ou PNG.", "Tu navegador no puede abrir esta foto. Utiliza una foto JPG o PNG.", "Il browser non riesce ad aprire questa foto. Usa una foto JPG o PNG."],
 liveImageTooLarge:["De foto is te groot om te uploaden. Kies een kleinere JPG- of PNG-foto en probeer opnieuw.", "The photo is too large to upload. Choose a smaller JPG or PNG photo and try again.", "Das Foto ist zu groß zum Hochladen. Wähle ein kleineres JPG- oder PNG-Foto und versuche es erneut.", "La photo est trop volumineuse pour être envoyée. Choisissez une photo JPG ou PNG plus petite et réessayez.", "La foto es demasiado grande para subirla. Elige una foto JPG o PNG más pequeña e inténtalo de nuevo.", "La foto è troppo grande per essere caricata. Scegli una foto JPG o PNG più piccola e riprova."],
 liveServerError:["De server heeft het versturen niet bevestigd. Je ingevulde gegevens staan er nog. Probeer het over een moment opnieuw.", "The server did not confirm the submission. Your details are still here. Please try again in a moment.", "Der Server hat das Senden nicht bestätigt. Deine Angaben sind noch vorhanden. Bitte versuche es in einem Moment erneut.", "Le serveur n’a pas confirmé l’envoi. Vos données sont conservées. Veuillez réessayer dans un instant.", "El servidor no ha confirmado el envío. Tus datos siguen aquí. Inténtalo de nuevo en un momento.", "Il server non ha confermato l’invio. I tuoi dati sono ancora qui. Riprova tra un momento."],
 liveMailNote:['Je inzending is opgeslagen. De ontvangst van de bevestigingsmail kon niet worden gecontroleerd. Bewaar je deelnemersnummer en neem bij vragen contact op.','Your submission is saved. Receipt of the confirmation email could not be verified. Keep your participant number and contact us with any questions.','Dein Beitrag ist gespeichert. Der Empfang der Bestätigungs-E-Mail konnte nicht geprüft werden. Bewahre deine Teilnehmernummer auf und kontaktiere uns bei Fragen.','Votre envoi est enregistré. La réception du courriel n’a pas pu être vérifiée. Conservez votre numéro et contactez-nous en cas de question.','Tu envío está guardado. No se pudo verificar la recepción del correo. Guarda tu número y contáctanos si tienes preguntas.','Il tuo invio è salvato. La ricezione dell’e-mail non è stata verificata. Conserva il numero e contattaci per domande.'],
 adminLiveNote:['Inzendingen verschijnen pas na goedkeuring. Contactberichten blijven privé.','Submissions appear only after approval. Contact messages stay private.','Beiträge erscheinen erst nach Freigabe. Kontaktnachrichten bleiben privat.','Les envois apparaissent après validation. Les messages restent privés.','Los envíos aparecen tras su aprobación. Los mensajes son privados.','Gli invii appaiono dopo l’approvazione. I messaggi rimangono privati.'],
 adminMailNote:['Bij goedkeuring wordt automatisch de bestaande UWFL-maildienst aangeroepen met de verzendregio van dit paneel.','Approval automatically calls the existing UWFL mail service with this panel’s shipping region.','Die Freigabe ruft automatisch den bestehenden UWFL-Maildienst mit der Versandregion auf.','La validation appelle automatiquement le service de messagerie UWFL avec la région d’expédition.','La aprobación activa automáticamente el servicio de correo UWFL con la región de envío.','L’approvazione attiva automaticamente il servizio e-mail UWFL con la regione di spedizione.'],
 adminMessages:['Privéberichten','Private messages','Private Nachrichten','Messages privés','Mensajes privados','Messaggi privati'],
 adminHandled:['Afhandelen','Mark handled','Als erledigt markieren','Marquer comme traité','Marcar atendido','Segna come gestito'],
 adminOrgMedia:['Organisaties en media','Organisations and media','Organisationen und Medien','Organisations et médias','Organizaciones y medios','Organizzazioni e media'],
 adminMailStatus:['Mailcontrole','Mail status','E-Mail-Status','État des e-mails','Estado del correo','Stato delle e-mail'],
 adminMailPending:['De maildienst heeft de verzending niet bevestigd. Controleer dit voordat je opnieuw een bericht verstuurt.','The mail service has not confirmed sending. Check before sending another message.','Der Maildienst hat den Versand nicht bestätigt. Vor erneutem Versand prüfen.','Le service n’a pas confirmé l’envoi. Vérifiez avant de renvoyer un message.','El servicio no ha confirmado el envío. Compruébalo antes de enviar otro mensaje.','Il servizio non ha confermato l’invio. Verifica prima di inviare un altro messaggio.'],
 adminMailUnknown:['Het paneel is goedgekeurd. De mailverzending is niet bevestigd; kijk bij Mailcontrole.','The panel is approved. Email sending is unconfirmed; check Mail status.','Das Paneel ist freigegeben. E-Mail-Versand unbestätigt; prüfe E-Mail-Status.','Le panneau est validé. L’envoi du mail n’est pas confirmé ; consultez l’état des e-mails.','El panel está aprobado. El envío de correo no está confirmado; revisa su estado.','Il pannello è approvato. Invio e-mail non confermato; controlla lo stato.'],
 adminMakerPending:['Keur eerst de aanmelding van deze maker goed. Het paneel blijft in de wachtrij.','Approve this maker’s registration first. The panel remains in the queue.','Gib zuerst die Anmeldung dieses Makers frei. Das Paneel bleibt in der Warteschlange.','Validez d’abord l’inscription de ce créateur. Le panneau reste en attente.','Aprueba primero el registro del creador. El panel permanece en espera.','Approva prima l’iscrizione dell’autore. Il pannello resta in attesa.'],
 adminImageRequired:['Er ontbreekt een geldige foto of een logo. Deze inzending is nog niet goedgekeurd.','A valid photo or logo is missing. This submission has not been approved.','Ein gültiges Foto oder Logo fehlt. Dieser Beitrag wurde nicht freigegeben.','Une photo ou un logo valide manque. Cet envoi n’est pas validé.','Falta una foto o logo válido. Este envío no está aprobado.','Manca una foto o un logo valido. Questo invio non è approvato.']
};
Object.assign(window.UWFL_UI,copy);
const uploaded=new WeakMap();
const RECAPTCHA_SITE_KEY='6Lddlx4tAAAAAHZCoPVDvaYgUaHXy0Dwf89eRs8B';
function recaptcha(action){
 return new Promise((resolve,reject)=>{
  if(!window.grecaptcha?.ready){resolve('');return;}
  const timer=setTimeout(()=>reject(Object.assign(new Error('recaptcha_failed'),{code:'recaptcha_failed'})),9000);
  window.grecaptcha.ready(()=>{
   window.grecaptcha.execute(RECAPTCHA_SITE_KEY,{action}).then(token=>{clearTimeout(timer);resolve(token||'');},error=>{clearTimeout(timer);reject(Object.assign(error instanceof Error?error:new Error('recaptcha_failed'),{code:'recaptcha_failed'}));});
  });
 });
}
async function post(endpoint,data,action='submit'){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),55000);
 try{
  const token=await recaptcha(action);
  const response=await fetch('/.netlify/functions/'+endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,recaptcha_token:token}),credentials:'omit',signal:controller.signal});
  const responseError=code=>Object.assign(new Error(code),{code});
   if(response.status===413)throw responseError('upload_too_large');
   let result;
   try{
    result=typeof response.text==='function'?JSON.parse(await response.text()):await response.json();
    if(!result||typeof result!=='object'||Array.isArray(result))throw new Error('invalid_response');
   }catch{throw responseError('invalid_server_response');}
  if(!response.ok||result.ok===false){const error=new Error(result.error||'service_unavailable');error.code=result.error;throw error;}
  return result;
 }finally{clearTimeout(timer);}
}
 function imageKind(file){
  if(!file)return '';
  const type=String(file.type||'').toLowerCase(),name=String(file.name||'');
  if(['image/jpeg','image/png','image/webp'].includes(type))return 'image';
  if(['image/heic','image/heif','image/heic-sequence','image/heif-sequence'].includes(type))return 'heic';
  if(!type||type==='application/octet-stream'){
   if(/[.](heic|heif)$/i.test(name))return 'heic';
   if(/[.](jpe?g|png|webp)$/i.test(name))return 'image';
  }
  return '';
 }
 async function imageData(file){
  if(!file)throw new Error('image_required');
  if(!imageKind(file)||file.size===0)throw new Error('image_unreadable');
  if(file.size>25*1024*1024)throw new Error('image_too_large');
  const url=URL.createObjectURL(file),image=new Image(),canvas=document.createElement('canvas');
  try{
   try{
    image.src=url;await image.decode();
    if(!image.naturalWidth||!image.naturalHeight)throw new Error('image_unreadable');
   }catch{throw new Error('image_unreadable');}
   const ctx=canvas.getContext('2d');
   if(!ctx)throw new Error('image_unreadable');
   let longest=Math.min(1800,Math.max(image.naturalWidth,image.naturalHeight));
   const limit=4000000;
   const encode=(type,quality)=>{try{return canvas.toDataURL(type,quality)||'';}catch{return '';}};
   const draw=white=>{
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if(white){ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);}
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
   };
   for(let attempt=0;attempt<8;attempt++){
    const scale=Math.min(1,longest/image.naturalWidth,longest/image.naturalHeight);
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    let data=encode('image/webp',.88);
    if(!data.startsWith('data:image/webp;base64,')||data.length>limit){
     if(ctx.clearRect&&ctx.fillRect)draw(true);
     for(const quality of [.88,.72,.58,.45]){
      data=encode('image/jpeg',quality);
      if(!data.startsWith('data:image/jpeg;base64,')||data.length<=limit)break;
     }
    }
    const match=/^data:(image[/](?:jpeg|png|webp));base64,/.exec(data);
    if(!match)throw new Error('image_unreadable');
    if(data.length<=limit)return {fileData:data,fileType:match[1],fileName:file.name};
    longest=Math.max(1,Math.floor(longest*.75));
   }
   throw new Error('image_too_large');
  }finally{URL.revokeObjectURL(url);}
 }
async function upload(file,endpoint,extra={}){
 let known=uploaded.get(file);if(!known){known=new Map();uploaded.set(file,known);}
 if(known.has(endpoint))return known.get(endpoint);
 const task=(async()=>{const image=await imageData(file);const result=await post(endpoint,{...image,...extra},'upload');if(!result.url)throw new Error('upload_failed');return result.url;})();
 known.set(endpoint,task);
 try{return await task;}catch(error){known.delete(endpoint);throw error;}
}
function id(draft){return draft._requestId||(draft._requestId=crypto.randomUUID());}
function selectedCountry(draft,key){return draft[key]==='Other'?draft[key+'-other']:draft[key];}
window.UWFL_SUBMIT={
 imageKind,
 async join(draft,photo,lang){
  const data={request_id:id(draft),naam:draft.name,bedrijf:draft.company,email:draft.email,land:selectedCountry(draft,'country'),telefoon:draft.phone,vak:draft.trade,bericht:draft.story,type:{maker:'Maker',contributor:'Contributor',participant:'Participant',student:'Student'}[draft.role],social_post:draft.share,lang};
  data.photo_url=await upload(photo.file,'upload-photo');return post('register',data,'register');
 },
 lookup(draft){return post('panel-lookup',{participant_number:draft['participant-number'],email:draft['panel-email']},'lookup');},
 async panel(draft,photos,lang){
  const data={...window.UWFL_PANEL.fromDraft(draft),request_id:id(draft),participant_number:draft['participant-number'],email:draft['panel-email'],shipping_country:selectedCountry(draft,'shipping-country'),lang};
  if(!photos.length||photos.length>8)throw new Error('image_required');
  data.photos=[];
  for(const photo of photos)data.photos.push(await upload(photo.file,'panel-photo',{participant_number:data.participant_number,email:data.email}));
  return post('panel-submit',data,'panel');
 },
 async profile(kind,draft,logo,lang){
  const org=kind!=='sponsor';
  const data={request_id:id(draft),company:draft['contact-company'],name:draft['contact-company'],country:selectedCountry(draft,'profile-country'),contact_email:draft['contact-email'],submitter_email:draft['contact-email'],contact_phone:draft['contact-phone'],contact_website:draft['contact-website'],why:draft.why,what:draft.what,role:[draft.why,draft.what].filter(Boolean).join('\n\n'),category:kind==='media-partner'?'media':'organisation',lang};
  data.logo_url=await upload(logo.file,org?'org-logo':'sponsor-logo');return post(org?'org-submit':'sponsor-submit',data,org?'organisation':'sponsor');
 },
 contact(draft,context,lang){return post('contact-submit',{request_id:id(draft),name:draft['contact-name'],company:draft['contact-company'],email:draft['contact-email'],message:draft['contact-message'],context,lang},'contact');},
 error(error){const code=error.code||error.message;
  if(code==='upload_too_large'||code==='image_too_large')return 'liveImageTooLarge';
  if(code==='image_unreadable')return 'liveImageDecode';
  if(code==='invalid_server_response')return 'liveServerError';
  if(error.code==='credentials_mismatch'||error.code==='missing_credentials')return 'liveCredentials';if(error.code==='rate_limited')return 'liveRate';if(error.code==='recaptcha_failed')return 'liveCaptcha';if(/invalid_|image_|missing_/.test(error.code||error.message))return 'liveInvalid';return 'liveError';}
};
})();
