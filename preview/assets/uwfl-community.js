/* UWFL Floorum — members-only feed under the existing Community tab (#people).
   Access is decided by the server: the feed is only returned with a valid signed session token. */
(()=>{
'use strict';
const initialActivation=(()=>{
 const m=/^#(?:floorum|people|community)&activate=(.*)$/.exec(location.hash);
 if(m){history.replaceState(history.state,'',location.pathname+location.search+'#floorum');
  try{sessionStorage.setItem('uwfl_community_activation',m[1]);}catch{}
  return m[1];}
 try{return location.hash==='#floorum'?sessionStorage.getItem('uwfl_community_activation'):null;}catch{return null;}
})();
const API='/.netlify/functions/community';
const KEY='uwfl_community_session';
const LANGS=['nl','en','de','fr','es','it','pt','pl'];
// order: nl, en, de, fr, es, it, pt, pl
const C={
 loginTabFirst:["Eerste keer? Deelnemersnummer + e-mail","First time? Participant number + email","Zum ersten Mal? Teilnehmernummer + E-Mail","Première fois ? Numéro de participant + e-mail","¿Primera vez? Número de participante + correo","Prima volta? Numero partecipante + email","Primeira vez? Número de participante + e-mail","Pierwszy raz? Numer uczestnika + e-mail"],
 loginTabBack:["Al eerder ingelogd? Deelnemersnummer + wachtwoord","Logged in before? Participant number + password","Schon einmal angemeldet? Teilnehmernummer + Passwort","Déjà connecté ? Numéro de participant + mot de passe","¿Ya iniciaste sesión antes? Número de participante + contraseña","Hai già effettuato l’accesso? Numero partecipante + password","Já entrou antes? Número de participante + palavra-passe","Logowałeś się wcześniej? Numer uczestnika + hasło"],
 pushTurnOn:["Meldingen aanzetten","Turn on notifications","Benachrichtigungen einschalten","Activer les notifications","Activar notificaciones","Attiva le notifiche","Ativar notificações","Włącz powiadomienia"],
 pushOn:["Meldingen staan aan","Notifications are on","Benachrichtigungen sind an","Les notifications sont activées","Las notificaciones están activadas","Le notifiche sono attive","As notificações estão ativadas","Powiadomienia są włączone"],
 pushOff:["Meldingen uitzetten","Turn off notifications","Benachrichtigungen ausschalten","Désactiver les notifications","Desactivar notificaciones","Disattiva le notifiche","Desativar notificações","Wyłącz powiadomienia"],
 pushUnsupported:["Meldingen werken hier niet. Op een iPhone: installeer de app op het beginscherm (iOS 16.4 of nieuwer) en zet meldingen daar aan.","Notifications are not available here. On iPhone, install the app on the Home Screen (iOS 16.4 or later) and turn notifications on there.","Benachrichtigungen sind hier nicht verfügbar. Auf dem iPhone: App zum Home-Bildschirm hinzufügen (iOS 16.4 oder neuer) und dort einschalten.","Les notifications ne sont pas disponibles ici. Sur iPhone, installez l’app sur l’écran d’accueil (iOS 16.4 ou plus récent) et activez-les là.","Las notificaciones no están disponibles aquí. En iPhone, instala la app en la pantalla de inicio (iOS 16.4 o posterior) y actívalas allí.","Le notifiche non sono disponibili qui. Su iPhone, installa l’app nella schermata Home (iOS 16.4 o successivo) e attivale lì.","As notificações não estão disponíveis aqui. No iPhone, instale a app no ecrã principal (iOS 16.4 ou posterior) e ative-as lá.","Powiadomienia nie są tu dostępne. Na iPhonie zainstaluj aplikację na ekranie początkowym (iOS 16.4 lub nowszy) i włącz je tam."],
 pushDenied:["Meldingen zijn geblokkeerd in de browserinstellingen.","Notifications are blocked in the browser settings.","Benachrichtigungen sind in den Browsereinstellungen blockiert.","Les notifications sont bloquées dans les réglages du navigateur.","Las notificaciones están bloqueadas en los ajustes del navegador.","Le notifiche sono bloccate nelle impostazioni del browser.","As notificações estão bloqueadas nas definições do navegador.","Powiadomienia są zablokowane w ustawieniach przeglądarki."],
 official:["Officieel · UWFL","Official · UWFL","Offiziell · UWFL","Officiel · UWFL","Oficial · UWFL","Ufficiale · UWFL","Oficial · UWFL","Oficjalne · UWFL"],
 pinned:["Vastgezet","Pinned","Angepinnt","Épinglé","Fijado","In evidenza","Fixado","Przypięte"],
 edited:["bewerkt","edited","bearbeitet","modifié","editado","modificato","editado","edytowano"],
 aboutTitle:["Waarvoor is het Floorum?","What is the Floorum for?","Wofür ist das Floorum da?","À quoi sert le Floorum ?","¿Para qué sirve el Floorum?","A cosa serve il Floorum?","Para que serve o Floorum?","Do czego służy Floorum?"],
 aboutText:["Het UWFL Floorum is de ontmoetingsplek voor UWFL-deelnemers. Deel je voortgang en foto’s van werk in uitvoering, stel vragen over je paneel, verzending of de tentoonstelling, help en inspireer collega-vloerleggers, blijf verbonden met de UWFL-familie en ontvang het laatste nieuws en de updates van UWFL — in de geest van iets doorgeven aan anderen.", "The UWFL Floorum is the meeting place for UWFL participants. Share your progress and work-in-progress photos, ask questions about your panel, shipping or the exhibition, help and inspire fellow floor layers, stay connected with the UWFL family, and get the latest news and updates from UWFL — in the spirit of paying it forward.", "Das UWFL Floorum ist der Treffpunkt für UWFL-Teilnehmende. Teile deine Fortschritte und Fotos deiner laufenden Arbeiten, stelle Fragen zu deinem Paneel, zum Versand oder zur Ausstellung, hilf anderen Bodenlegerinnen und Bodenlegern und inspiriere sie, bleibe mit der UWFL-Familie verbunden und erhalte die neuesten Nachrichten und Updates von UWFL — im Sinne davon, Gutes weiterzugeben.", "Le UWFL Floorum est le lieu de rencontre des participants UWFL. Partagez vos avancées et des photos de vos travaux en cours, posez des questions sur votre panneau, l’expédition ou l’exposition, aidez et inspirez d’autres poseurs de sols, restez en contact avec la famille UWFL et recevez les dernières nouvelles et informations d’UWFL — dans l’esprit de transmettre à votre tour.", "El UWFL Floorum es el punto de encuentro de los participantes de UWFL. Comparte tus avances y fotos de tu trabajo en curso, haz preguntas sobre tu panel, el envío o la exposición, ayuda e inspira a otros instaladores de suelos, mantente en contacto con la familia UWFL y recibe las últimas noticias y novedades de UWFL, con el espíritu de transmitir a otros lo que recibimos.", "Il UWFL Floorum è il luogo d’incontro dei partecipanti UWFL. Condividi i tuoi progressi e le foto dei lavori in corso, fai domande sul tuo pannello, sulla spedizione o sulla mostra, aiuta e ispira altri posatori di pavimenti, rimani in contatto con la famiglia UWFL e ricevi le ultime notizie e gli aggiornamenti di UWFL, nello spirito di trasmettere ad altri ciò che riceviamo.", "O UWFL Floorum é o ponto de encontro dos participantes da UWFL. Partilhe os seus progressos e fotografias do trabalho em curso, faça perguntas sobre o seu painel, o envio ou a exposição, ajude e inspire outros instaladores de pavimentos, mantenha-se ligado à família UWFL e receba as últimas notícias e atualizações da UWFL — no espírito de transmitir aos outros o bem que recebemos.", "UWFL Floorum to miejsce spotkań uczestników UWFL. Dziel się postępami i zdjęciami trwających prac, zadawaj pytania dotyczące swojego panelu, wysyłki lub wystawy, pomagaj innym podłogowcom i inspiruj ich, utrzymuj kontakt z rodziną UWFL oraz otrzymuj najnowsze wiadomości i aktualizacje od UWFL — w duchu przekazywania dobra dalej."],
 introWelcome:["Welkom op het UWFL Floorum!","Welcome to the UWFL Floorum!","Willkommen im UWFL Floorum!","Bienvenue sur le UWFL Floorum !","¡Te damos la bienvenida al UWFL Floorum!","Ti diamo il benvenuto nel UWFL Floorum!","Boas-vindas ao UWFL Floorum!","Witamy na UWFL Floorum!"],
 introAsk:["Stel jezelf kort voor aan de groep.","Briefly introduce yourself to the group","Stell dich der Gruppe kurz vor.","Présentez-vous brièvement au groupe.","Preséntate brevemente al grupo.","Presentati brevemente al gruppo.","Apresente-se brevemente ao grupo.","Przedstaw się krótko grupie."],
 introStart:["Mezelf voorstellen","Introduce myself","Mich vorstellen","Me présenter","Presentarme","Presentarmi","Apresentar-me","Przedstaw się"],
 introLater:["Later","Later","Später","Plus tard","Más tarde","Più tardi","Mais tarde","Później"],
 postType:["Soort bericht","Post type","Art des Beitrags","Type de publication","Tipo de publicación","Tipo di pubblicazione","Tipo de publicação","Rodzaj posta"],
 normalPost:["Bericht","Post","Beitrag","Publication","Publicación","Post","Publicação","Post"],
 introduction:["Kennismaking","Introduction","Vorstellung","Présentation","Presentación","Presentazione","Apresentação","Przedstawienie się"],
 introBadge:["Intro","Intro","Intro","Intro","Intro","Intro","Intro","Intro"],
 introPlaceholder:["Vertel wie je bent, waar je vandaan komt en wat je graag doet met houten vloeren…","Tell us who you are, where you are from and what you enjoy about wood flooring…","Erzähl uns, wer du bist, woher du kommst und was dir an Holzböden gefällt…","Dites-nous qui vous êtes, d’où vous venez et ce que vous aimez dans les parquets…","Cuéntanos quién eres, de dónde eres y qué te gusta de los suelos de madera…","Raccontaci chi sei, da dove vieni e cosa ti piace dei pavimenti in legno…","Diga-nos quem é, de onde vem e do que gosta nos pavimentos de madeira…","Napisz, kim jesteś, skąd pochodzisz i co lubisz w drewnianych podłogach…"],
 fallbackIntro:['Log in met je deelnemersnummer en het e-mailadres van je inschrijving om berichten te lezen en te plaatsen.','Log in with your participant number and the email address of your registration to read and share posts.','Melde dich mit deiner Teilnehmernummer und der E-Mail-Adresse deiner Anmeldung an, um Beiträge zu lesen und zu teilen.','Connectez-vous avec votre numéro de participant et l’adresse e-mail de votre inscription pour lire et publier des messages.','Inicia sesión con tu número de participante y el correo de tu inscripción para leer y publicar mensajes.','Accedi con il tuo numero di partecipante e l’e-mail della tua iscrizione per leggere e pubblicare messaggi.','Entre com o seu número de participante e o e-mail da sua inscrição para ler e publicar mensagens.','Zaloguj się numerem uczestnika i adresem e-mail z rejestracji, aby czytać i dodawać posty.'],
 fallbackFailed:["Inloggen lukt niet. Het e-mailadres komt niet overeen of staat nog niet bij UWFL geregistreerd. Controleer je gegevens of neem contact op met UWFL om je toegang tot de community te activeren.", "We could not log you in. The email address doesn't match or is not on file with UWFL yet. Please check your details, or contact UWFL to activate your community access.", "Anmeldung fehlgeschlagen. Die E-Mail-Adresse stimmt nicht überein oder ist bei UWFL noch nicht hinterlegt. Prüfe deine Angaben oder kontaktiere UWFL, um deinen Zugang zur Community zu aktivieren.", "Connexion impossible. L’adresse e-mail ne correspond pas ou n’est pas encore enregistrée auprès d’UWFL. Vérifiez vos informations ou contactez UWFL pour activer votre accès à la communauté.", "No se pudo iniciar sesión. El correo no coincide o UWFL aún no lo tiene registrado. Revisa tus datos o contacta con UWFL para activar tu acceso a la comunidad.", "Accesso non riuscito. L’indirizzo e-mail non corrisponde o non è ancora registrato presso UWFL. Controlla i tuoi dati o contatta UWFL per attivare l’accesso alla community.", "Não foi possível entrar. O e-mail não corresponde ou ainda não está registado na UWFL. Verifique os seus dados ou contacte a UWFL para ativar o seu acesso à comunidade.", "Logowanie nie powiodło się. Adres e-mail nie pasuje lub nie jest jeszcze zarejestrowany w UWFL. Sprawdź dane lub skontaktuj się z UWFL, aby aktywować dostęp do społeczności."],
 usePassword:["Ik heb al een wachtwoord", "I already have a password", "Ich habe bereits ein Passwort", "J’ai déjà un mot de passe", "Ya tengo una contraseña", "Ho già una password", "Já tenho uma palavra-passe", "Mam już hasło"],
 useEmail:["Inloggen met deelnemersnummer en e-mailadres", "Log in with participant number and email address", "Mit Teilnehmernummer und E-Mail-Adresse anmelden", "Se connecter avec le numéro de participant et l’e-mail", "Iniciar sesión con número de participante y correo", "Accedi con numero di partecipante ed e-mail", "Entrar com número de participante e e-mail", "Zaloguj się numerem uczestnika i adresem e-mail"],
 authRetry:["Opnieuw proberen", "Try again", "Erneut versuchen", "Réessayer", "Intentar de nuevo", "Riprova", "Tentar novamente", "Spróbuj ponownie"],
 floorumSubtitle:["De community voor UWFL-deelnemers", "the community for UWFL participants", "Die Community für UWFL-Teilnehmende", "La communauté des participants UWFL", "La comunidad para participantes de UWFL", "La community per i partecipanti UWFL", "A comunidade para participantes da UWFL", "Społeczność uczestników UWFL"],
 gateIntro:["Meld je aan met je deelnemersnummer of e-mailadres en je wachtwoord om berichten te lezen en te plaatsen.", "Log in with your participant number or email address and your password to read and share posts.", "Melde dich mit deiner Teilnehmernummer oder E-Mail-Adresse und deinem Passwort an, um Beiträge zu lesen und zu teilen.", "Connectez-vous avec votre numéro de participant ou votre adresse e-mail et votre mot de passe pour lire et publier des messages.", "Inicia sesión con tu número de participante o correo electrónico y tu contraseña para leer y publicar mensajes.", "Accedi con il tuo numero di partecipante o indirizzo e-mail e la tua password per leggere e pubblicare messaggi.", "Entre com o seu número de participante ou e-mail e a sua palavra-passe para ler e publicar mensagens.", "Zaloguj się numerem uczestnika lub adresem e-mail i hasłem, aby czytać i dodawać posty."],
 loginFailed:["Inloggen lukt niet. Controleer je deelnemersnummer of e-mailadres en je wachtwoord.", "We could not log you in. Please check your participant number or email address and your password.", "Anmeldung fehlgeschlagen. Bitte prüfe deine Teilnehmernummer oder E-Mail-Adresse und dein Passwort.", "Connexion impossible. Vérifiez votre numéro de participant ou votre adresse e-mail et votre mot de passe.", "No se pudo iniciar sesión. Revisa tu número de participante o correo electrónico y tu contraseña.", "Accesso non riuscito. Controlla il numero di partecipante o l’indirizzo e-mail e la password.", "Não foi possível entrar. Verifique o seu número de participante ou e-mail e a sua palavra-passe.", "Nie udało się zalogować. Sprawdź numer uczestnika lub adres e-mail oraz hasło."],
 identifier:["Deelnemersnummer of e-mailadres", "Participant number or email address", "Teilnehmernummer oder E-Mail-Adresse", "Numéro de participant ou adresse e-mail", "Número de participante o correo electrónico", "Numero di partecipante o indirizzo e-mail", "Número de participante ou e-mail", "Numer uczestnika lub adres e-mail"],
 password:["Wachtwoord", "Password", "Passwort", "Mot de passe", "Contraseña", "Password", "Palavra-passe", "Hasło"],
 firstTime:["Eerste keer? Activeer je account", "First time here? Activate your account", "Zum ersten Mal hier? Aktiviere dein Konto", "Première visite ? Activez votre compte", "¿Primera vez aquí? Activa tu cuenta", "È la tua prima volta? Attiva il tuo account", "É a sua primeira vez? Ative a sua conta", "Pierwszy raz tutaj? Aktywuj konto"],
 forgot:["Wachtwoord vergeten?", "Forgot your password?", "Passwort vergessen?", "Mot de passe oublié ?", "¿Olvidaste tu contraseña?", "Password dimenticata?", "Esqueceu-se da palavra-passe?", "Nie pamiętasz hasła?"],
 activateTitle:["Activeer je account", "Activate your account", "Aktiviere dein Konto", "Activez votre compte", "Activa tu cuenta", "Attiva il tuo account", "Ative a sua conta", "Aktywuj konto"],
 requestIntro:["Vul je deelnemersnummer en het e-mailadres van je inschrijving in. We sturen je een link waarmee je een wachtwoord kunt aanmaken.", "Enter your participant number and the email address of your registration. We will send you a link to create a password.", "Gib deine Teilnehmernummer und die E-Mail-Adresse deiner Anmeldung ein. Wir senden dir einen Link, mit dem du ein Passwort erstellen kannst.", "Saisissez votre numéro de participant et l’adresse e-mail de votre inscription. Nous vous enverrons un lien pour créer un mot de passe.", "Introduce tu número de participante y el correo de tu inscripción. Te enviaremos un enlace para crear una contraseña.", "Inserisci il tuo numero di partecipante e l’e-mail della tua iscrizione. Ti invieremo un link per creare una password.", "Introduza o seu número de participante e o e-mail da sua inscrição. Enviaremos uma ligação para criar uma palavra-passe.", "Podaj numer uczestnika i adres e-mail z rejestracji. Wyślemy Ci link do utworzenia hasła."],
 sendLink:["Stuur mij een link", "Send me a link", "Link senden", "M’envoyer un lien", "Enviarme un enlace", "Inviami un link", "Enviar-me uma ligação", "Wyślij mi link"],
 linkSent:["Als dit overeenkomt met onze gegevens, hebben we je een e-mail met een link gestuurd. Controleer ook je spammap. De link is 24 uur geldig.", "If this matches our records, we've sent you an email with a link. Please also check your spam folder. The link is valid for 24 hours.", "Wenn dies mit unseren Daten übereinstimmt, haben wir dir eine E-Mail mit einem Link gesendet. Prüfe auch deinen Spam-Ordner. Der Link ist 24 Stunden gültig.", "Si ces informations correspondent à nos données, nous vous avons envoyé un e-mail avec un lien. Vérifiez aussi vos courriers indésirables. Le lien est valable 24 heures.", "Si los datos coinciden con nuestros registros, te hemos enviado un correo con un enlace. Revisa también la carpeta de spam. El enlace es válido durante 24 horas.", "Se i dati corrispondono ai nostri, ti abbiamo inviato un’e-mail con un link. Controlla anche la cartella spam. Il link è valido per 24 ore.", "Se estes dados corresponderem aos nossos registos, enviámos-lhe um e-mail com uma ligação. Verifique também a pasta de spam. A ligação é válida durante 24 horas.", "Jeśli dane są zgodne z naszymi, wysłaliśmy Ci e-mail z linkiem. Sprawdź też folder spam. Link jest ważny przez 24 godziny."],
 backLogin:["Terug naar inloggen", "Back to log in", "Zurück zur Anmeldung", "Retour à la connexion", "Volver a iniciar sesión", "Torna all’accesso", "Voltar ao início de sessão", "Wróć do logowania"],
 createPassword:["Maak je wachtwoord aan", "Create your password", "Erstelle dein Passwort", "Créez votre mot de passe", "Crea tu contraseña", "Crea la tua password", "Crie a sua palavra-passe", "Utwórz hasło"],
 newPassword:["Nieuw wachtwoord", "New password", "Neues Passwort", "Nouveau mot de passe", "Nueva contraseña", "Nuova password", "Nova palavra-passe", "Nowe hasło"],
 confirmPassword:["Bevestig wachtwoord", "Confirm password", "Passwort bestätigen", "Confirmez le mot de passe", "Confirma la contraseña", "Conferma la password", "Confirme a palavra-passe", "Potwierdź hasło"],
 passwordHint:["Gebruik minimaal 10 tekens.", "Use at least 10 characters.", "Verwende mindestens 10 Zeichen.", "Utilisez au moins 10 caractères.", "Usa al menos 10 caracteres.", "Usa almeno 10 caratteri.", "Utilize pelo menos 10 caracteres.", "Użyj co najmniej 10 znaków."],
 passwordShort:["Je wachtwoord moet minimaal 10 tekens bevatten.", "Your password must contain at least 10 characters.", "Dein Passwort muss mindestens 10 Zeichen enthalten.", "Votre mot de passe doit contenir au moins 10 caractères.", "Tu contraseña debe tener al menos 10 caracteres.", "La password deve contenere almeno 10 caratteri.", "A sua palavra-passe deve ter pelo menos 10 caracteres.", "Hasło musi mieć co najmniej 10 znaków."],
 passwordLong:["Je wachtwoord is te lang. Gebruik maximaal 256 tekens.", "Your password is too long. Use no more than 256 characters.", "Dein Passwort ist zu lang. Verwende höchstens 256 Zeichen.", "Votre mot de passe est trop long. Utilisez au maximum 256 caractères.", "Tu contraseña es demasiado larga. Usa como máximo 256 caracteres.", "La password è troppo lunga. Usa al massimo 256 caratteri.", "A sua palavra-passe é demasiado longa. Utilize no máximo 256 caracteres.", "Hasło jest za długie. Użyj maksymalnie 256 znaków."],
 passwordMismatch:["De wachtwoorden komen niet overeen.", "The passwords do not match.", "Die Passwörter stimmen nicht überein.", "Les mots de passe ne correspondent pas.", "Las contraseñas no coinciden.", "Le password non corrispondono.", "As palavras-passe não coincidem.", "Hasła nie są identyczne."],
 savePassword:["Wachtwoord opslaan", "Save password", "Passwort speichern", "Enregistrer le mot de passe", "Guardar contraseña", "Salva password", "Guardar palavra-passe", "Zapisz hasło"],
 invalidLink:["Deze link is ongeldig, verlopen of al gebruikt. Vraag in de geïnstalleerde UWFL-app een nieuwe link aan.", "This link is invalid, expired or already used. Request a new link in the installed UWFL app.", "Dieser Link ist ungültig, abgelaufen oder bereits verwendet. Fordere in der installierten UWFL-App einen neuen Link an.", "Ce lien n’est pas valide, a expiré ou a déjà été utilisé. Demandez un nouveau lien dans l’application UWFL installée.", "Este enlace no es válido, ha caducado o ya se ha utilizado. Solicita un nuevo enlace en la aplicación UWFL instalada.", "Questo link non è valido, è scaduto o è già stato utilizzato. Richiedi un nuovo link nell’app UWFL installata.", "Esta ligação não é válida, expirou ou já foi utilizada. Peça uma nova ligação na aplicação UWFL instalada.", "Ten link jest nieprawidłowy, wygasł lub został już użyty. Poproś o nowy link w zainstalowanej aplikacji UWFL."],
 passwordDone:["Je wachtwoord is opgeslagen", "Your password has been saved", "Dein Passwort wurde gespeichert", "Votre mot de passe a été enregistré", "Tu contraseña se ha guardado", "La tua password è stata salvata", "A sua palavra-passe foi guardada", "Hasło zostało zapisane"],
 openAppLogin:["Open nu de geïnstalleerde UWFL-app, ga naar Floorum en log in met je deelnemersnummer en wachtwoord.", "Now open the installed UWFL app, go to Floorum and log in with your participant number and password.", "Öffne jetzt die installierte UWFL-App, gehe zu Floorum und melde dich mit deiner Teilnehmernummer und deinem Passwort an.", "Ouvrez maintenant l’application UWFL installée, allez dans Floorum et connectez-vous avec votre numéro de participant et votre mot de passe.", "Ahora abre la aplicación UWFL instalada, ve a Floorum e inicia sesión con tu número de participante y tu contraseña.", "Ora apri l’app UWFL installata, vai su Floorum e accedi con il tuo numero di partecipante e la tua password.", "Abra agora a aplicação UWFL instalada, vá ao Floorum e entre com o seu número de participante e a sua palavra-passe.", "Otwórz teraz zainstalowaną aplikację UWFL, przejdź do Floorum i zaloguj się numerem uczestnika i hasłem."],
 fillActivation:["Vul een geldig deelnemersnummer en e-mailadres in.", "Enter a valid participant number and email address.", "Gib eine gültige Teilnehmernummer und E-Mail-Adresse ein.", "Saisissez un numéro de participant et une adresse e-mail valides.", "Introduce un número de participante y un correo electrónico válidos.", "Inserisci un numero di partecipante e un indirizzo e-mail validi.", "Introduza um número de participante e um e-mail válidos.", "Podaj prawidłowy numer uczestnika i adres e-mail."],
 authLimited:["Te veel pogingen. Probeer het later opnieuw.", "Too many attempts. Please try again later.", "Zu viele Versuche. Bitte versuche es später erneut.", "Trop de tentatives. Veuillez réessayer plus tard.", "Demasiados intentos. Inténtalo de nuevo más tarde.", "Troppi tentativi. Riprova più tardi.", "Demasiadas tentativas. Tente novamente mais tarde.", "Zbyt wiele prób. Spróbuj ponownie później."],
 fillLogin:["Vul je deelnemersnummer of e-mailadres en je wachtwoord in.", "Enter your participant number or email address and your password.", "Gib deine Teilnehmernummer oder E-Mail-Adresse und dein Passwort ein.", "Saisissez votre numéro de participant ou votre adresse e-mail et votre mot de passe.", "Introduce tu número de participante o correo electrónico y tu contraseña.", "Inserisci il numero di partecipante o l’indirizzo e-mail e la password.", "Introduza o número de participante ou e-mail e a palavra-passe.", "Podaj numer uczestnika lub adres e-mail oraz hasło."],
 closeActivation:["Sluiten", "Close", "Schließen", "Fermer", "Cerrar", "Chiudi", "Fechar", "Zamknij"],
 title:['UWFL Floorum','UWFL Floorum','UWFL Floorum','UWFL Floorum','UWFL Floorum','UWFL Floorum','UWFL Floorum','UWFL Floorum'],
 membersOnly:['Alleen voor leden – voor goedgekeurde UWFL-deelnemers','Members only – for approved UWFL participants','Nur für Mitglieder – für bestätigte UWFL-Teilnehmende','Réservé aux membres – pour les participants UWFL approuvés','Solo para miembros: para participantes aprobados de UWFL','Solo per i membri – per i partecipanti UWFL approvati','Apenas para membros – para participantes aprovados da UWFL','Tylko dla członków – dla zatwierdzonych uczestników UWFL'],
 number:['Deelnemersnummer','Participant number','Teilnehmernummer','Numéro de participant','Número de participante','Numero di partecipante','Número de participante','Numer uczestnika'],
 email:['E-mailadres','Email address','E-Mail-Adresse','Adresse e-mail','Correo electrónico','Indirizzo e-mail','E-mail','Adres e-mail'],
 login:['Inloggen','Log in','Anmelden','Se connecter','Iniciar sesión','Accedi','Entrar','Zaloguj się'],
 logout:['Uitloggen','Log out','Abmelden','Se déconnecter','Cerrar sesión','Esci','Sair','Wyloguj się'],
 contactHint:["Heb je nog geen e-mailadres bij UWFL geregistreerd? Neem eerst contact op met UWFL om je toegang tot UWFL Floorum te activeren.", "Have you not registered an email address with UWFL yet? Please contact UWFL first to activate your UWFL Floorum access.", "Hast du noch keine E-Mail-Adresse bei UWFL registriert? Kontaktiere zuerst UWFL, um deinen Zugang zu UWFL Floorum zu aktivieren.", "Vous n’avez pas encore enregistré d’adresse e-mail auprès d’UWFL ? Contactez d’abord UWFL pour activer votre accès à UWFL Floorum.", "¿Aún no has registrado un correo en UWFL? Contacta primero con UWFL para activar tu acceso a UWFL Floorum.", "Non hai ancora registrato un indirizzo e-mail presso UWFL? Contatta prima UWFL per attivare l’accesso a UWFL Floorum.", "Ainda não registou um e-mail na UWFL? Contacte primeiro a UWFL para ativar o seu acesso ao UWFL Floorum.", "Nie masz jeszcze zarejestrowanego adresu e-mail w UWFL? Najpierw skontaktuj się z UWFL, aby aktywować dostęp do UWFL Floorum."],
 contactButton:["Contact opnemen met UWFL", "Contact UWFL", "UWFL kontaktieren", "Contacter UWFL", "Contactar con UWFL", "Contatta UWFL", "Contactar a UWFL", "Skontaktuj się z UWFL"],
 sessionEnded:['Je sessie is verlopen. Log opnieuw in.','Your session has ended. Please log in again.','Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.','Votre session a expiré. Veuillez vous reconnecter.','Tu sesión ha terminado. Vuelve a iniciar sesión.','La sessione è scaduta. Accedi di nuovo.','A sua sessão terminou. Entre novamente.','Sesja wygasła. Zaloguj się ponownie.'],
 welcome:['Welkom,','Welcome,','Willkommen,','Bienvenue,','Bienvenido/a,','Benvenuto/a,','Bem-vindo/a,','Witaj,'],
 share:['Deel iets op UWFL Floorum…','Share something on UWFL Floorum…','Teile etwas auf UWFL Floorum…','Partagez quelque chose sur UWFL Floorum…','Comparte algo en UWFL Floorum…','Condividi qualcosa su UWFL Floorum…','Partilhe algo no UWFL Floorum…','Podziel się czymś w UWFL Floorum…'],
 newPost:['Nieuw bericht','New post','Neuer Beitrag','Nouveau message','Nueva publicación','Nuovo post','Nova publicação','Nowy post'],
 placeholder:['Wat wil je delen of vragen?','What would you like to share or ask?','Was möchtest du teilen oder fragen?','Que souhaitez-vous partager ou demander ?','¿Qué quieres compartir o preguntar?','Cosa vuoi condividere o chiedere?','O que gostaria de partilhar ou perguntar?','Czym chcesz się podzielić lub o co zapytać?'],
 addPhotos:['Foto’s toevoegen','Add photos','Fotos hinzufügen','Ajouter des photos','Añadir fotos','Aggiungi foto','Adicionar fotos','Dodaj zdjęcia'],
 photosHint:['Alleen foto’s, maximaal 4. Ze worden automatisch verkleind.','Photos only, up to 4. They are resized automatically.','Nur Fotos, höchstens 4. Sie werden automatisch verkleinert.','Photos uniquement, 4 maximum. Elles sont redimensionnées automatiquement.','Solo fotos, máximo 4. Se redimensionan automáticamente.','Solo foto, massimo 4. Vengono ridimensionate automaticamente.','Apenas fotos, até 4. São redimensionadas automaticamente.','Tylko zdjęcia, maksymalnie 4. Są automatycznie zmniejszane.'],
 askQuestion:['Dit is een vraag','This is a question','Das ist eine Frage','C’est une question','Es una pregunta','È una domanda','Isto é uma pergunta','To jest pytanie'],
 question:['Vraag','Question','Frage','Question','Pregunta','Domanda','Pergunta','Pytanie'],
 publish:['Plaatsen','Post','Veröffentlichen','Publier','Publicar','Pubblica','Publicar','Opublikuj'],
 cancel:['Annuleren','Cancel','Abbrechen','Annuler','Cancelar','Annulla','Cancelar','Anuluj'],
 posting:['Bezig met plaatsen…','Posting…','Wird veröffentlicht…','Publication…','Publicando…','Pubblicazione…','A publicar…','Publikowanie…'],
 like:['Leuk','Like','Gefällt mir','J’aime','Me gusta','Mi piace','Gosto','Lubię to'],
 likedBy:['Wie vonden dit leuk','Liked by','Wem das gefällt','Personnes qui aiment','A quién le gusta','A chi piace','Quem gostou','Komu się podoba'],
 showLikers:['Bekijk wie dit leuk vonden','See who liked this','Anzeigen, wem das gefällt','Voir qui aime','Ver a quién le gusta','Vedi a chi piace','Ver quem gostou','Zobacz, komu się podoba'],
 noLikes:['Nog geen likes.','No likes yet.','Noch keine Likes.','Pas encore de mentions J’aime.','Aún no hay me gusta.','Ancora nessun mi piace.','Ainda sem gostos.','Brak polubień.'],
 closeLikers:['Sluiten','Close','Schließen','Fermer','Cerrar','Chiudi','Fechar','Zamknij'],
 comment:['Reageren','Comment','Kommentieren','Commenter','Comentar','Commenta','Comentar','Skomentuj'],
 comments:['reacties','comments','Kommentare','commentaires','comentarios','commenti','comentários','komentarze'],
 commentPlaceholder:['Schrijf een reactie…','Write a comment…','Schreibe einen Kommentar…','Écrivez un commentaire…','Escribe un comentario…','Scrivi un commento…','Escreva um comentário…','Napisz komentarz…'],
 send:['Verstuur','Send','Senden','Envoyer','Enviar','Invia','Enviar','Wyślij'],
 report:['Melden','Report','Melden','Signaler','Denunciar','Segnala','Denunciar','Zgłoś'],
 reportPrompt:['Waarom wil je dit melden? (optioneel)','Why do you want to report this? (optional)','Warum möchtest du das melden? (optional)','Pourquoi voulez-vous le signaler ? (facultatif)','¿Por qué quieres denunciarlo? (opcional)','Perché vuoi segnalarlo? (facoltativo)','Porque quer denunciar? (opcional)','Dlaczego chcesz to zgłosić? (opcjonalnie)'],
 reported:['Bedankt, je melding is doorgegeven aan het UWFL-team.','Thank you, your report has been sent to the UWFL team.','Danke, deine Meldung wurde an das UWFL-Team gesendet.','Merci, votre signalement a été transmis à l’équipe UWFL.','Gracias, tu denuncia se ha enviado al equipo de UWFL.','Grazie, la segnalazione è stata inviata al team UWFL.','Obrigado, a sua denúncia foi enviada à equipa UWFL.','Dziękujemy, zgłoszenie trafiło do zespołu UWFL.'],
 remove:['Verwijderen','Delete','Löschen','Supprimer','Eliminar','Elimina','Eliminar','Usuń'],
 confirmRemove:['Dit bericht verwijderen?','Delete this post?','Diesen Beitrag löschen?','Supprimer ce message ?','¿Eliminar esta publicación?','Eliminare questo post?','Eliminar esta publicação?','Usunąć ten post?'],
 empty:['Nog geen berichten. Deel als eerste iets op UWFL Floorum!','No posts yet. Be the first to share something on UWFL Floorum!','Noch keine Beiträge. Teile als Erste/r etwas auf UWFL Floorum!','Aucun message pour l’instant. Soyez le premier à partager quelque chose !','Aún no hay publicaciones. ¡Sé el primero en compartir algo!','Ancora nessun post. Condividi qualcosa per primo!','Ainda não há publicações. Seja o primeiro a partilhar algo!','Brak postów. Podziel się czymś jako pierwszy!'],
 loading:['Even ophalen…','Loading…','Wird geladen…','Chargement…','Cargando…','Caricamento…','A carregar…','Ładowanie…'],
 error:['Er ging iets mis. Probeer het opnieuw.','Something went wrong. Please try again.','Etwas ist schiefgelaufen. Bitte versuche es erneut.','Une erreur est survenue. Veuillez réessayer.','Algo salió mal. Inténtalo de nuevo.','Si è verificato un errore. Riprova.','Ocorreu um erro. Tente novamente.','Coś poszło nie tak. Spróbuj ponownie.'],
 rateLimited:['Even geduld: je hebt kort na elkaar veel geplaatst. Probeer het later opnieuw.','Please wait: you have posted a lot in a short time. Try again later.','Bitte warte: du hast in kurzer Zeit viel gepostet. Versuche es später erneut.','Veuillez patienter : vous avez beaucoup publié en peu de temps. Réessayez plus tard.','Espera un poco: has publicado mucho en poco tiempo. Inténtalo más tarde.','Attendi: hai pubblicato molto in poco tempo. Riprova più tardi.','Aguarde: publicou muito em pouco tempo. Tente novamente mais tarde.','Poczekaj: w krótkim czasie dodano dużo treści. Spróbuj później.'],
 tooLarge:['De foto is te groot. Kies een kleinere foto.','The photo is too large. Please choose a smaller photo.','Das Foto ist zu groß. Bitte wähle ein kleineres Foto.','La photo est trop grande. Choisissez une photo plus petite.','La foto es demasiado grande. Elige una foto más pequeña.','La foto è troppo grande. Scegli una foto più piccola.','A foto é demasiado grande. Escolha uma foto mais pequena.','Zdjęcie jest za duże. Wybierz mniejsze zdjęcie.'],
 notImage:['Alleen foto’s kunnen worden geplaatst, geen video’s of andere bestanden.','Only photos can be added, no videos or other files.','Nur Fotos können hinzugefügt werden, keine Videos oder anderen Dateien.','Seules les photos peuvent être ajoutées, pas de vidéos ni d’autres fichiers.','Solo se pueden añadir fotos, no vídeos ni otros archivos.','Si possono aggiungere solo foto, non video o altri file.','Só é possível adicionar fotos, não vídeos ou outros ficheiros.','Można dodawać tylko zdjęcia, nie filmy ani inne pliki.'],
 maxPhotos:['Maximaal 4 foto’s per bericht.','Up to 4 photos per post.','Höchstens 4 Fotos pro Beitrag.','4 photos maximum par message.','Máximo 4 fotos por publicación.','Massimo 4 foto per post.','Até 4 fotos por publicação.','Maksymalnie 4 zdjęcia na post.'],
 directory:['Bekijk alle deelnemers','See all participants','Alle Teilnehmenden ansehen','Voir tous les participants','Ver todos los participantes','Vedi tutti i partecipanti','Ver todos os participantes','Zobacz wszystkich uczestników'],
 backToCommunity:['Terug naar UWFL Floorum','Back to UWFL Floorum','Zurück zur UWFL Floorum','Retour à UWFL Floorum','Volver a UWFL Floorum','Torna a UWFL Floorum','Voltar à UWFL Floorum','Wróć do UWFL Floorum'],
 all:['Alles','All','Alle','Tout','Todo','Tutto','Tudo','Wszystko'],
 questions:['Vragen','Questions','Fragen','Questions','Preguntas','Domande','Perguntas','Pytania'],
 you:['jij','you','du','vous','tú','tu','você','Ty'],
 rules:['Wees vriendelijk en respectvol. Berichten zijn direct zichtbaar; het UWFL-team kan berichten verbergen.','Be kind and respectful. Posts appear immediately; the UWFL team can hide posts.','Sei freundlich und respektvoll. Beiträge sind sofort sichtbar; das UWFL-Team kann Beiträge ausblenden.','Soyez aimable et respectueux. Les messages sont visibles immédiatement ; l’équipe UWFL peut les masquer.','Sé amable y respetuoso. Las publicaciones aparecen al momento; el equipo de UWFL puede ocultarlas.','Sii gentile e rispettoso. I post sono visibili subito; il team UWFL può nasconderli.','Seja gentil e respeitoso. As publicações aparecem de imediato; a equipa UWFL pode ocultá-las.','Bądź miły i pełen szacunku. Posty są widoczne od razu; zespół UWFL może je ukryć.'],
 installTitle:["Installeer de UWFL-app om deel te nemen aan UWFL Floorum", "Install the UWFL app to join UWFL Floorum", "Installiere die UWFL-App, um UWFL Floorum beizutreten", "Installez l’application UWFL pour rejoindre UWFL Floorum", "Instala la app de UWFL para unirte a UWFL Floorum", "Installa l’app UWFL per unirti a UWFL Floorum", "Instale a app UWFL para participar no UWFL Floorum", "Zainstaluj aplikację UWFL, aby dołączyć do UWFL Floorum"],
 installIntro:["UWFL Floorum is beschikbaar in de geïnstalleerde app. Het installeren is gratis en je hebt geen appstore nodig. Open daarna UWFL via het icoon op je beginscherm en tik op Floorum.", "UWFL Floorum is available in the installed app. Installing is free and you don’t need an app store. Then open UWFL from the icon on your home screen and tap Floorum.", "UWFL Floorum ist in der installierten App verfügbar. Die Installation ist kostenlos und du brauchst keinen App-Store. Öffne danach UWFL über das Symbol auf deinem Startbildschirm und tippe auf Floorum.", "UWFL Floorum est disponible dans l’application installée. L’installation est gratuite et ne nécessite pas de boutique d’applications. Ouvrez ensuite UWFL depuis l’icône de votre écran d’accueil et touchez Floorum.", "UWFL Floorum está disponible en la app instalada. La instalación es gratuita y no necesitas una tienda de aplicaciones. Después, abre UWFL desde el icono de tu pantalla de inicio y toca Floorum.", "UWFL Floorum è disponibile nell’app installata. L’installazione è gratuita e non serve un app store. Poi apri UWFL dall’icona nella schermata Home e tocca Floorum.", "A UWFL Floorum está disponível na app instalada. A instalação é gratuita e não precisa de uma loja de aplicações. Depois, abra a UWFL através do ícone no ecrã principal e toque em Floorum.", "UWFL Floorum jest dostępna w zainstalowanej aplikacji. Instalacja jest bezpłatna i nie wymaga sklepu z aplikacjami. Następnie otwórz UWFL za pomocą ikony na ekranie głównym i dotknij Floorum."],
 installButton:["UWFL-app installeren", "Install UWFL app", "UWFL-App installieren", "Installer l’application UWFL", "Instalar la app UWFL", "Installa l’app UWFL", "Instalar a app UWFL", "Zainstaluj aplikację UWFL"],
 installAndroid:["Open het menu (⋮) van Chrome.|Kies ‘App installeren’ of ‘Toevoegen aan startscherm’.|Open UWFL via het nieuwe icoon.", "Open Chrome’s menu (⋮).|Choose ‘Install app’ or ‘Add to Home screen’.|Open UWFL from the new icon.", "Öffne das Chrome-Menü (⋮).|Wähle ‚App installieren‘ oder ‚Zum Startbildschirm hinzufügen‘.|Öffne UWFL über das neue Symbol.", "Ouvrez le menu de Chrome (⋮).|Choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ».|Ouvrez UWFL depuis la nouvelle icône.", "Abre el menú de Chrome (⋮).|Elige «Instalar aplicación» o «Añadir a la pantalla de inicio».|Abre UWFL desde el nuevo icono.", "Apri il menu di Chrome (⋮).|Scegli «Installa app» o «Aggiungi a schermata Home».|Apri UWFL dalla nuova icona.", "Abra o menu do Chrome (⋮).|Escolha «Instalar aplicação» ou «Adicionar ao ecrã principal».|Abra a UWFL através do novo ícone.", "Otwórz menu Chrome (⋮).|Wybierz „Zainstaluj aplikację” lub „Dodaj do ekranu głównego”.|Otwórz UWFL za pomocą nowej ikony."],
 installIos:["Open deze pagina in Safari en tik op Deel.|Kies ‘Zet op beginscherm’.|Laat ‘Open als webapp’ aan als je deze optie ziet en tik op ‘Voeg toe’.", "Open this page in Safari and tap Share.|Choose ‘Add to Home Screen’.|Keep ‘Open as Web App’ enabled if shown, then tap ‘Add’.", "Öffne diese Seite in Safari und tippe auf Teilen.|Wähle ‚Zum Home-Bildschirm‘.|Lass ‚Als Web-App öffnen‘ aktiviert, falls diese Option erscheint, und tippe auf ‚Hinzufügen‘.", "Ouvrez cette page dans Safari et touchez Partager.|Choisissez « Sur l’écran d’accueil ».|Laissez « Ouvrir comme app web » activé si cette option apparaît, puis touchez « Ajouter ».", "Abre esta página en Safari y toca Compartir.|Elige «Añadir a pantalla de inicio».|Mantén activado «Abrir como app web» si aparece esa opción y toca «Añadir».", "Apri questa pagina in Safari e tocca Condividi.|Scegli «Aggiungi alla schermata Home».|Lascia attivo «Apri come app web» se vedi questa opzione, poi tocca «Aggiungi».", "Abra esta página no Safari e toque em Partilhar.|Escolha «Adicionar ao ecrã principal».|Mantenha «Abrir como app web» ativado se esta opção aparecer e toque em «Adicionar».", "Otwórz tę stronę w Safari i dotknij Udostępnij.|Wybierz „Do ekranu początkowego”.|Pozostaw włączoną opcję „Otwórz jako aplikację webową”, jeśli się pojawi, i dotknij „Dodaj”."],
 installDesktop:["Gebruik het installatie-icoon in de adresbalk of open het menu van je browser.|Kies ‘App installeren’ en bevestig.|Je kunt ook deze pagina op je telefoon openen om de app daar te installeren.", "Use the install icon in the address bar or open your browser’s menu.|Choose ‘Install app’ and confirm.|You can also open this page on your phone to install the app there.", "Nutze das Installationssymbol in der Adressleiste oder öffne das Browsermenü.|Wähle ‚App installieren‘ und bestätige.|Du kannst diese Seite auch auf deinem Handy öffnen, um die App dort zu installieren.", "Utilisez l’icône d’installation dans la barre d’adresse ou ouvrez le menu du navigateur.|Choisissez « Installer l’application » et confirmez.|Vous pouvez aussi ouvrir cette page sur votre téléphone pour y installer l’application.", "Usa el icono de instalación de la barra de direcciones o abre el menú del navegador.|Elige «Instalar aplicación» y confirma.|También puedes abrir esta página en tu teléfono para instalar la app allí.", "Usa l’icona di installazione nella barra degli indirizzi o apri il menu del browser.|Scegli «Installa app» e conferma.|Puoi anche aprire questa pagina sul telefono per installare lì l’app.", "Use o ícone de instalação na barra de endereço ou abra o menu do navegador.|Escolha «Instalar aplicação» e confirme.|Também pode abrir esta página no telemóvel para instalar a app aí.", "Użyj ikony instalacji na pasku adresu lub otwórz menu przeglądarki.|Wybierz „Zainstaluj aplikację” i potwierdź.|Możesz też otworzyć tę stronę na telefonie, aby zainstalować tam aplikację."],
 installDone:["De UWFL-app is geïnstalleerd. Open UWFL via het icoon op je beginscherm.", "The UWFL app is installed. Open UWFL from the icon on your home screen.", "Die UWFL-App ist installiert. Öffne UWFL über das Symbol auf deinem Startbildschirm.", "L’application UWFL est installée. Ouvrez UWFL depuis l’icône de votre écran d’accueil.", "La app UWFL está instalada. Abre UWFL desde el icono de tu pantalla de inicio.", "L’app UWFL è installata. Apri UWFL dall’icona nella schermata Home.", "A app UWFL está instalada. Abra a UWFL através do ícone no ecrã principal.", "Aplikacja UWFL jest zainstalowana. Otwórz UWFL za pomocą ikony na ekranie głównym."],
 installHint:["Zie je de optie niet, of heb je deze pagina in Instagram of Facebook geopend? Open de pagina dan eerst in Chrome (Android) of Safari (iPhone).", "Don’t see the option, or opened this page inside Instagram or Facebook? First open the page in Chrome (Android) or Safari (iPhone).", "Du siehst die Option nicht oder hast diese Seite in Instagram oder Facebook geöffnet? Öffne die Seite zuerst in Chrome (Android) oder Safari (iPhone).", "Vous ne voyez pas l’option ou avez ouvert cette page dans Instagram ou Facebook ? Ouvrez d’abord la page dans Chrome (Android) ou Safari (iPhone).", "¿No ves la opción o abriste esta página dentro de Instagram o Facebook? Abre primero la página en Chrome (Android) o Safari (iPhone).", "Non vedi l’opzione o hai aperto questa pagina in Instagram o Facebook? Apri prima la pagina in Chrome (Android) o Safari (iPhone).", "Não vê a opção ou abriu esta página no Instagram ou Facebook? Abra primeiro a página no Chrome (Android) ou Safari (iPhone).", "Nie widzisz tej opcji lub strona została otwarta w Instagramie lub na Facebooku? Najpierw otwórz ją w Chrome (Android) lub Safari (iPhone)."],
};
const lang=()=>{const l=(document.documentElement.lang||'en').slice(0,2).toLowerCase();return LANGS.includes(l)?l:'en';};
const t=k=>{const row=C[k]||[k,k];return row[LANGS.indexOf(lang())]||row[1];};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function floorumLinkRanges(text) {
 const value=String(text??'');
 const pattern=/(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;
 const out=[];
 let m;
 while((m=pattern.exec(value))!==null){
  const start=m.index;
  const prev=start>0?value[start-1]:'';
  if(prev&&/[\p{L}\p{N}_@./\\:@-]/u.test(prev))continue;
  let raw=m[0];
  while(raw){
   const last=raw[raw.length-1];
   if(/[.,;:!?…。，、！？；：”’»›*_]/u.test(last)){
    if(last==='_'&&!raw.slice(0,-1).includes('_'))break;
    raw=raw.slice(0,-1);continue;
   }
   const pairs={')':'(',']':'[','}':'{'};
   if(pairs[last]){
    const open=pairs[last];
    let opens=0,closes=0;
    for(const ch of raw){if(ch===open)opens++;else if(ch===last)closes++;}
    if(closes>opens){raw=raw.slice(0,-1);continue;}
   }
   break;
  }
  if(!raw)continue;
  const href=/^www\./i.test(raw)?'https://'+raw:raw;
  try{
   const u=new URL(href);
   if(u.protocol!=='http:'&&u.protocol!=='https:')continue;
   if(!u.hostname)continue;
   if(/^www\./i.test(raw)&&!/^www\.[^.\s/\\]+\.[^.\s/\\]+/i.test(raw))continue;
   if(/^https?:\/\/[^/\\]/i.test(href)===false)continue;
   out.push({start,end:start+raw.length,raw,href});
  }catch{}
 }
 return out;
}
const linkedBody=value=>{
 const escaped=esc(value);
 // Work on escaped text. Escaped quotes and angle brackets delimit URLs.
 const decode=v=>v.replace(/&(amp|lt|gt|quot|#39);/g,(_,e)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"}[e]));
 const pattern=/(?:https?:\/\/|www\.)(?:(?!&(?:lt|gt|quot|#39);)[^\s<>"'])+/gi;
 let result='',lastIndex=0,m;
 while((m=pattern.exec(escaped))!==null){
  const start=m.index;
  const previous=decode(escaped.slice(Math.max(0,start-6),start));
  const prev=previous?previous[previous.length-1]:'';
  if(prev&&/[\p{L}\p{N}_@./\\:-]/u.test(prev))continue;
  const raw=decode(m[0]);
  const ranges=floorumLinkRanges(raw);
  if(!ranges.length||ranges[0].start!==0)continue;
  const link=ranges[0];
  result+=escaped.slice(lastIndex,start)+'<a class="uc-url" href="'+esc(link.href)+'" target="_blank" rel="nofollow noopener noreferrer ugc">'+esc(link.raw)+'</a>';
  lastIndex=start+esc(link.raw).length;
 }
 return result+escaped.slice(lastIndex);
};
const nl=s=>linkedBody(s).replace(/\n/g,'<br>');
const heart='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 20.3 4.6 13a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9A4.6 4.6 0 0 1 19.4 13Z"/></svg>';

// UX gate only: access to community data is still decided by the server session.
const displayModes=['standalone','window-controls-overlay'].map(m=>window.matchMedia?.('(display-mode: '+m+')'));
function installedApp(){
 if(navigator.standalone===true)return true;
 if(displayModes.some(m=>m?.matches))return true;
 try{
  if(document.referrer.startsWith('android-app://'))sessionStorage.setItem('uwfl_android_app','1');
  return sessionStorage.getItem('uwfl_android_app')==='1';
 }catch{return document.referrer.startsWith('android-app://');}
}
function storedSession(){
 try{
  let value=localStorage.getItem(KEY)||'';
  const legacy=sessionStorage.getItem(KEY)||'';
  if(!value&&legacy){value=legacy;localStorage.setItem(KEY,value);}
  sessionStorage.removeItem(KEY);
  if(value){
   try{
    const part=value.split('.')[0].replace(/-/g,'+').replace(/_/g,'/');
    const data=JSON.parse(atob(part));
    if(!(data.exp>Date.now()/1000)){localStorage.removeItem(KEY);value='';}
   }catch{localStorage.removeItem(KEY);value='';}
  }
  return value;
 }catch{return '';}
}
let token='';try{token=storedSession();}catch{}
let appMode=installedApp(),installPrompt=null,appInstalled=false;
let state={status:token?'loading':'guest',feed:null,error:'',composing:false,draft:{body:'',kind:'post',photos:[]},filter:'all',openComments:new Set(),busy:false,notice:''};
let directoryMode=false,directoryHTML='',rendering=false,lastLang='';

async function call(action,data={},auth=true){
 const headers={'Content-Type':'application/json'};
 if(auth&&token)headers.Authorization='Bearer '+token;
 const r=await fetch(API,{method:'POST',credentials:'omit',cache:'no-store',headers,body:JSON.stringify({action,...data}),signal:AbortSignal.timeout(55000)});
 const raw=await r.text();let out=null;
 try{out=JSON.parse(raw);}catch{throw Error(r.status===413?'tooLarge':'error');}
 if(r.status===401&&auth){logout(false);throw Error('sessionEnded');}
 if(!r.ok||out.ok===false){const e=Error((out&&out.error)||'error');e.code=(out&&out.error)||'';throw e;}
 return out;
}
function message(err){const code=err&&(err.code||err.message);if(code==='rate_limited')return t('rateLimited');if(code==='tooLarge'||code==='image_too_large')return t('tooLarge');if(code==='sessionEnded'||code==='login_required')return t('sessionEnded');if(code==='invalid_image')return t('notImage');return t('error');}

function onCommunityTab(){const h=location.hash.slice(1);return h==='floorum';}

async function loadFeed(){
 if(!appMode){paint();return;}
 if(!token){state.status='guest';paint();return;}
 state.status=state.feed?'ready':'loading';paint();
 try{state.feed=await call('feed');state.status='ready';state.error='';await refreshPushState();paint();setTimeout(focusPushPost,0);}
 catch(err){if(!token){state.status='guest';state.error=message(err);}else{state.status='error';state.error=message(err);}}
 paint();
}
function logout(repaint=true){closeLikers();token='';try{localStorage.removeItem(KEY);}catch{}try{sessionStorage.removeItem(KEY);}catch{}state.feed=null;state.status='guest';state.composing=false;state.introError='';if(repaint)paint();}

function when(iso){try{return new Intl.DateTimeFormat(lang(),{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(iso));}catch{return '';}}
function initials(name){return esc(String(name||'U').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase());}
function avatar(name){return '<span class="uc-avatar" aria-hidden="true">'+initials(name)+'</span>';}

let authView='login',authSent=false,activation=null;
const authFields={identifier:'',number:'',email:''};
function authError(err){
 const code=err&&(err.code||err.message);
 return ({rate_limited:t('authLimited'),invalid_link:t('invalidLink'),password_short:t('passwordShort'),password_long:t('passwordLong'),password_mismatch:t('passwordMismatch'),missing_credentials:t('fillActivation'),credentials_mismatch:t('loginFailed')})[code]||t('error');
}
let aboutOpen=false;
function aboutFloorum(){return '<section class="uc-about"><h2>'+esc(t('aboutTitle'))+'</h2><p>'+esc(t('aboutText'))+'</p></section>';}
function authHeader(intro, tabs){
 return '<div class="shell uc"><section class="uc-gate" aria-labelledby="uc-title"><div class="eyebrow">UWFL · Pay It Forward</div><h1 id="uc-title">'+t('title')+'</h1><p class="uc-subtitle">'+esc(t('floorumSubtitle'))+'</p>'+
 '<p class="uc-members"><span class="uc-lock" aria-hidden="true">🔒</span> '+esc(t('membersOnly'))+'</p>'+(tabs||'')+aboutFloorum()+(intro?'<p class="uc-lead">'+esc(intro)+'</p>':'');
}
function authEnd(){return '<p class="uc-directory-link"><a href="#participants">'+esc(t('directory'))+' ↗</a></p></section></div>';}
function authAlert(){return state.error?'<div class="uc-error" role="alert"><p>'+esc(state.error)+'</p></div>':'';}
function contactHint(){return '<div class="uc-contact-hint"><p>'+esc(t('contactHint'))+'</p>'+contactLink()+'</div>';}
let mailReady=null,authConfigStarted=false;
function loadAuthConfig(){
 if(authConfigStarted)return;
 authConfigStarted=true;
 call('auth_config',{},false).then(out=>{mailReady=out.password_login===true;})
 .catch(()=>{mailReady='error';}).finally(()=>paint());
}

function loginTabs(active){
 return '<div class="uc-login-tabs" role="tablist" aria-label="Login">'+
  '<button type="button" role="tab" class="uc-login-tab" data-uc-auth="'+(mailReady?'request':'login')+'" aria-selected="'+(active==='first'?'true':'false')+'">'+esc(t('loginTabFirst'))+'</button>'+
  '<button type="button" role="tab" class="uc-login-tab" data-uc-auth="password" aria-selected="'+(active==='password'?'true':'false')+'">'+esc(t('loginTabBack'))+'</button>'+
  '</div>';
}
function gate(){
 const disabled=state.busy?' disabled':'';
 if(mailReady===null)loadAuthConfig();
 if(mailReady===null||mailReady==='error'){
  return authHeader('')+(mailReady==='error'
   ? '<p class="uc-error" role="alert">'+esc(t('error'))+'</p><button type="button" class="button" data-uc-auth="retry">'+esc(t('authRetry'))+'</button>'
   : '<p class="uc-loading" role="status">'+esc(t('loading'))+'</p>')+contactHint()+authEnd();
 }
 if(!mailReady&&authView!=='password'){
  return authHeader(t('fallbackIntro'), loginTabs('first'))+
   '<form id="uc-email-login" class="uc-form" novalidate><label>'+esc(t('number'))+'<input name="number" inputmode="numeric" autocomplete="off" required maxlength="10" placeholder="#0000" value="'+esc(authFields.number)+'"></label>'+
   '<label>'+esc(t('email'))+'<input name="email" type="email" autocomplete="email" required maxlength="254" value="'+esc(authFields.email)+'"></label>'+
   (state.error?'<div class="uc-error" role="alert"><p>'+esc(state.error)+'</p>'+contactLink()+'</div>':'')+
   '<button class="button" type="submit"'+disabled+'>'+esc(t('login'))+'</button></form>'+
   (state.error?'':contactHint())+authEnd();
 }
 if(authView==='request'||authView==='forgot'){
  const title=authView==='forgot'?t('forgot'):t('activateTitle');
  return authHeader('', loginTabs('first'))+'<h2 class="uc-auth-title">'+esc(title)+'</h2><p class="uc-lead">'+esc(t('requestIntro'))+'</p>'+
   (authSent?'<p class="uc-notice" role="status">'+esc(t('linkSent'))+'</p>':'')+
   '<form id="uc-request" class="uc-form" novalidate><label>'+esc(t('number'))+'<input name="number" inputmode="numeric" autocomplete="off" required maxlength="10" placeholder="#0000" value="'+esc(authFields.number)+'"></label>'+
   '<label>'+esc(t('email'))+'<input name="email" type="email" autocomplete="email" required maxlength="254" value="'+esc(authFields.email)+'"></label>'+
   authAlert()+'<button class="button" type="submit"'+disabled+'>'+esc(t('sendLink'))+'</button></form>'+
   '<div class="uc-auth-links"><button type="button" class="uc-link" data-uc-auth="login">'+esc(t('backLogin'))+'</button></div>'+
   contactHint()+authEnd();
 }
 return authHeader(t('gateIntro'), loginTabs('password'))+
 '<form id="uc-login" class="uc-form" novalidate><label>'+esc(t('identifier'))+'<input name="identifier" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="254" value="'+esc(authFields.identifier)+'"></label>'+
 '<label>'+esc(t('password'))+'<input name="password" type="password" autocomplete="current-password" required maxlength="256"></label>'+
 authAlert()+'<button class="button" type="submit"'+disabled+'>'+esc(t('login'))+'</button></form>'+
 '<div class="uc-auth-links">'+(mailReady
   ? '<button type="button" class="uc-link" data-uc-auth="request">'+esc(t('firstTime'))+'</button>'+
     '<button type="button" class="uc-link" data-uc-auth="forgot">'+esc(t('forgot'))+'</button>'
   : '<button type="button" class="uc-link" data-uc-auth="login">'+esc(t('useEmail'))+'</button>')+'</div>'+
 contactHint()+authEnd();
}
function activationView(){
 const a=activation;
 let content='';
 if(a.done){
  content='<h2 class="uc-auth-title">'+esc(t('passwordDone'))+'</h2><p class="uc-lead" role="status">'+esc(t('openAppLogin'))+'</p>'+
   '<p><strong>'+esc(t('number'))+': #'+esc(String(a.number).padStart(4,'0'))+'</strong></p>'+
   '<button type="button" class="button secondary" data-uc-auth="close">'+esc(t('closeActivation'))+'</button>';
 }else if(a.checking){
  content='<p class="uc-loading" role="status">'+esc(t('loading'))+'</p>';
 }else if(!a.valid){
  content=authAlert()+'<p><button type="button" class="button secondary" data-uc-auth="close">'+esc(t('closeActivation'))+'</button></p>'+contactHint();
 }else{
  const title=a.purpose==='reset'?t('newPassword'):t('createPassword');
  content='<h2 class="uc-auth-title">'+esc(title)+'</h2><form id="uc-set-password" class="uc-form" novalidate>'+
   '<input type="text" name="username" autocomplete="username" value="'+esc(String(a.number))+'" hidden>'+
   '<label>'+esc(t('newPassword'))+'<input name="password" type="password" autocomplete="new-password" required minlength="10" maxlength="256" aria-describedby="uc-password-hint"></label>'+
   '<p class="uc-hint" id="uc-password-hint">'+esc(t('passwordHint'))+'</p>'+
   '<label>'+esc(t('confirmPassword'))+'<input name="confirm" type="password" autocomplete="new-password" required minlength="10" maxlength="256"></label>'+
   authAlert()+'<button class="button" type="submit"'+(state.busy?' disabled':'')+'>'+esc(t('savePassword'))+'</button></form>';
 }
 return authHeader('')+content+authEnd();
}
function saveActivation(){
 try{if(activation&&activation.token&&!activation.done)sessionStorage.setItem('uwfl_community_activation',activation.token);else sessionStorage.removeItem('uwfl_community_activation');}catch{}
}
async function verifyActivation(value){
 const current={token:value,checking:true,valid:false,purpose:'activation',done:false,number:null};
 activation=current;directoryMode=false;state.busy=false;state.error='';saveActivation();paint();
 try{
  const out=await call('check_activation',{token:value},false);
  if(activation!==current)return;
  current.valid=true;current.purpose=out.purpose;current.number=out.participant_number;
 }catch(err){if(activation!==current)return;state.error=authError(err);}
 current.checking=false;paint();
}
function captureActivation(){
 const m=/^#(?:floorum|people|community)&activate=(.*)$/.exec(location.hash);
 if(!m)return null;
 history.replaceState(history.state,'',location.pathname+location.search+'#floorum');
 return m[1];
}
function contactLink(){return '<a class="uc-contact-link" href="/information.html#contact">'+esc(t('contactButton'))+' ↗</a>';}
function introPrompt(){
 if(!state.feed?.show_intro_prompt||state.composing)return '';
 return '<section class="uc-intro" aria-labelledby="uc-intro-title"><h2 id="uc-intro-title">'+esc(t('introWelcome'))+'</h2><p>'+esc(t('introAsk'))+'</p>'+
 (state.introError?'<p class="uc-error" role="alert">'+esc(state.introError)+'</p>':'')+
 '<div class="uc-intro-actions"><button type="button" class="button" data-uc-intro>'+esc(t('introStart'))+'</button><button type="button" class="button secondary" data-uc-intro-later'+(state.introBusy?' disabled':'')+'>'+esc(t('introLater'))+'</button></div></section>';
}
function composerKind(f){const k=f.elements.post_type.value;return ['question','intro'].includes(k)?k:'post';}
function composer(){
 const d=state.draft;
 if(!state.composing)return '<button type="button" class="uc-composer-open" data-uc-compose>'+avatar(state.feed?.me?.name)+'<span>'+esc(t('share'))+'</span></button>';
 return '<form id="uc-post" class="uc-composer"><h2>'+esc(t('newPost'))+'</h2><textarea name="body" maxlength="2000" rows="4" placeholder="'+esc(t(d.kind==='intro'?'introPlaceholder':'placeholder'))+'">'+esc(d.body)+'</textarea>'+
 '<div class="uc-previews">'+d.photos.map((p,i)=>'<span class="uc-preview"><img src="'+esc(p.preview)+'" alt=""><button type="button" data-uc-remove-photo="'+i+'" aria-label="×">×</button></span>').join('')+'</div>'+
 '<div class="uc-composer-tools"><label class="uc-photo-btn">📷 '+esc(t('addPhotos'))+'<input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/*" multiple hidden data-uc-files></label>'+
 '<label class="uc-post-type"><span>'+esc(t('postType'))+'</span><select name="post_type">'+[['post','normalPost'],['question','question'],['intro','introduction']].map(([k,label])=>'<option value="'+k+'"'+(d.kind===k?' selected':'')+'>'+esc(t(label))+'</option>').join('')+'</select></label></div>'+
 '<p class="uc-hint">'+esc(t('photosHint'))+'</p>'+(state.error?'<p class="uc-error" role="alert">'+esc(state.error)+'</p>':'')+
 '<div class="uc-composer-actions"><button type="button" class="button secondary" data-uc-cancel>'+esc(t('cancel'))+'</button><button type="submit" class="button"'+(state.busy?' disabled':'')+'>'+esc(state.busy?t('posting'):t('publish'))+'</button></div></form>';
}
function commentView(c,postId){
 return '<div class="uc-comment">'+(c.official?'<img class="uc-avatar uc-official-logo" src="/assets/uwfl-logo.jpg" alt="">':avatar(c.author.name))+'<div class="uc-comment-body"><strong>'+esc(c.author.name)+'</strong>'+(c.official?' <span class="uc-tag uc-official-badge">✓ '+esc(t('official'))+'</span>':'')+'<p>'+nl(c.body)+'</p><div class="uc-meta"><time>'+esc(when(c.created_at))+'</time>'+
 (c.mine?'<button type="button" class="uc-link" data-uc-delete-comment="'+esc(c.id)+'">'+esc(t('remove'))+'</button>':'<button type="button" class="uc-link" data-uc-report-comment="'+esc(c.id)+'">'+esc(t('report'))+'</button>')+'</div></div></div>';
}
function postView(p){
  const n=p.comments.length;
 return '<article class="uc-post'+(p.official?' uc-official':'')+'" data-post="'+esc(p.id)+'"><header class="uc-post-head">'+(p.pinned?'<div class="uc-pinned">📌 '+esc(t('pinned'))+'</div>':'')+(p.official?'<img class="uc-avatar uc-official-logo" src="/assets/uwfl-logo.jpg" alt="">':avatar(p.author.name))+'<div><strong>'+esc(p.author.name)+'</strong> '+(p.official?'<span class="uc-tag uc-official-badge">✓ '+esc(t('official'))+'</span>':(p.founder?'<span class="uc-tag uc-official-badge">Founder · UWFL</span> <span class="uc-num">#'+String(p.author.participant_number).padStart(4,'0')+'</span>':'<span class="uc-num">#'+String(p.author.participant_number).padStart(4,'0')+'</span>'))+'<div class="uc-meta"><time>'+esc(when(p.created_at))+'</time>'+(p.updated_at?' <span>· '+esc(t('edited'))+'</span>':'')+''+(p.kind==='question'?'<span class="uc-tag">❓ '+esc(t('question'))+'</span>':p.kind==='intro'?'<span class="uc-tag uc-tag-intro">👋 '+esc(t('introBadge'))+'</span>':'')+'</div></div></header>'+
 (p.body.trim()?'<p class="uc-text">'+nl(p.body)+'</p>':'')+
 (p.photos.length?'<div class="uc-photos uc-photos-'+p.photos.length+'">'+p.photos.map(ph=>'<a href="'+esc(ph.url)+'" target="_blank" rel="noopener"><img src="'+esc(ph.url)+'" alt="" loading="lazy"></a>').join('')+'</div>':'')+
 '<div class="uc-counts">'+'<span>'+(p.likes?'<button type="button" class="uc-likers-btn" data-uc-likers="'+esc(p.id)+'" aria-haspopup="dialog" aria-label="'+esc(t('showLikers')+' ('+p.likes+')')+'">♥ '+p.likes+'</button>':'')+'</span><span>'+(n?n+' '+esc(t('comments')):'')+'</span></div>'+
 '<div class="uc-actions"><button type="button" class="uc-action'+(p.liked?' is-liked':'')+'" data-uc-like="'+esc(p.id)+'" aria-pressed="'+p.liked+'">'+heart+'<span>'+esc(t('like'))+(p.likes?' · '+p.likes:'')+'</span></button>'+
 '<button type="button" class="uc-action" data-uc-comments="'+esc(p.id)+'">💬 <span>'+esc(t('comment'))+'</span></button>'+
 (p.mine?'<button type="button" class="uc-action" data-uc-delete="'+esc(p.id)+'">'+esc(t('remove'))+'</button>':'<button type="button" class="uc-action" data-uc-report="'+esc(p.id)+'">'+esc(t('report'))+'</button>')+'</div>'+
 ((state.openComments.has(p.id)||p.comments.length)?'<div class="uc-comments">'+p.comments.map(c=>commentView(c,p.id)).join('')+'<form class="uc-comment-form" data-uc-comment-form="'+esc(p.id)+'"><input name="body" maxlength="1000" placeholder="'+esc(t('commentPlaceholder'))+'" autocomplete="off" required><button class="button" type="submit">'+esc(t('send'))+'</button></form></div>':'')+
 '</article>';
}

let pushState={supported:false,subscribed:false,busy:false,message:''};
function pushSupported(){
 return !!(window.isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window);
}
function pushControls(){
 if(state.status!=='ready')return '';
 if(!pushSupported())return '<p class="uc-push-hint">'+esc(t('pushUnsupported'))+'</p>';
 if(pushState.subscribed)return '<div class="uc-push"><span>'+esc(t('pushOn'))+'</span> <button type="button" class="uc-link" data-uc-push="off"'+(pushState.busy?' disabled':'')+'>'+esc(t('pushOff'))+'</button>'+(pushState.message?'<p class="uc-push-hint">'+esc(pushState.message)+'</p>':'')+'</div>';
 return '<div class="uc-push"><button type="button" class="button" data-uc-push="on"'+(pushState.busy?' disabled':'')+'>'+esc(t('pushTurnOn'))+'</button>'+(pushState.message?'<p class="uc-push-hint">'+esc(pushState.message)+'</p>':'')+'</div>';
}
function b64ToUint8(base64){
 const padding='='.repeat((4-base64.length%4)%4);
 const raw=atob((base64+padding).replace(/-/g,'+').replace(/_/g,'/'));
 return Uint8Array.from([...raw].map(c=>c.charCodeAt(0)));
}
async function refreshPushState(){
 pushState.supported=pushSupported();
 if(!pushState.supported||!token)return;
 try{
  const reg=await navigator.serviceWorker.getRegistration();
  if(!reg){pushState.subscribed=false;return;}
  const sub=await reg.pushManager.getSubscription();
  if(!sub){pushState.subscribed=false;return;}
  const out=await call('push_status',{endpoint:sub.endpoint});
  pushState.subscribed=!!out.subscribed;
 }catch{pushState.subscribed=false;}
}
async function enablePush(){
 pushState.busy=true;pushState.message='';paint();
 try{
  const permission=await Notification.requestPermission();
  if(permission!=='granted'){pushState.message=t('pushDenied');return;}
  const cfg=await call('push_config',{});
  if(!cfg.configured||!cfg.publicKey)throw Error('push');
  const reg=await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'});
  await navigator.serviceWorker.ready;
  let sub=await reg.pushManager.getSubscription();
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64ToUint8(cfg.publicKey)});
  await call('push_subscribe',{subscription:sub.toJSON()});
  pushState.subscribed=true;
 }catch(err){pushState.message=t('error');}
 finally{pushState.busy=false;paint();}
}
async function disablePush(){
 pushState.busy=true;pushState.message='';paint();
 try{
  const reg=await navigator.serviceWorker.ready;
  const sub=await reg.pushManager.getSubscription();
  if(sub){await call('push_unsubscribe',{endpoint:sub.endpoint});await sub.unsubscribe();}
  pushState.subscribed=false;
 }catch{pushState.message=t('error');}
 finally{pushState.busy=false;paint();}
}
function focusPushPost(){
 const id=new URLSearchParams(location.search).get('floorum_post');
 if(!id||!/^[0-9a-f-]{36}$/i.test(id))return;
 const el=document.querySelector('[data-post="'+id+'"]');
 if(el){el.scrollIntoView({block:'center'});el.classList.add('uc-post-target');}
}

function feedView(){
 if(state.status==='loading')return '<div class="shell uc"><p class="uc-loading" role="status">'+esc(t('loading'))+'</p></div>';
 if(state.status==='error')return '<div class="shell uc"><p class="uc-error" role="alert">'+esc(state.error)+'</p><button class="button" data-uc-reload>'+esc(t('loading'))+'</button></div>';
 const me=state.feed?.me||{};
 const posts=(state.feed?.posts||[]).filter(p=>state.filter==='all'||p.kind==='question');
 return '<div class="shell uc"><div class="uc-head"><div><div class="eyebrow">UWFL · Pay It Forward</div><h1>'+t('title')+'</h1><p class="uc-subtitle">'+esc(t('floorumSubtitle'))+'</p><p class="uc-members small"><span aria-hidden="true">🔒</span> '+esc(t('membersOnly'))+'</p></div>'+
 '<div class="uc-me"><span>'+esc(t('welcome'))+' <strong>'+esc(me.name||'')+'</strong></span><button type="button" class="uc-link" data-uc-logout>'+esc(t('logout'))+'</button></div></div>'+
 pushControls()+ 
 '<div class="uc-layout"><div class="uc-main">'+'<details class="uc-about uc-about-feed" data-uc-about'+(aboutOpen?' open':'')+'><summary>'+esc(t('aboutTitle'))+'</summary><p>'+esc(t('aboutText'))+'</p></details>'+introPrompt()+composer()+(state.notice?'<p class="uc-notice" role="status">'+esc(state.notice)+'</p>':'')+
 '<div class="uc-filters" role="tablist"><button type="button" role="tab" aria-selected="'+(state.filter==='all')+'" data-uc-filter="all">'+esc(t('all'))+'</button><button type="button" role="tab" aria-selected="'+(state.filter==='question')+'" data-uc-filter="question">'+esc(t('questions'))+'</button></div>'+
 (posts.length?posts.map(postView).join(''):'<p class="uc-empty">'+esc(t('empty'))+'</p>')+'</div>'+
 '<aside class="uc-side"><p>'+esc(t('rules'))+'</p><a href="#participants">'+esc(t('directory'))+' ↗</a></aside></div></div>';
}

function installView(){
 const ua=navigator.userAgent||'';
 const ios=/iPad|iPhone|iPod/.test(ua)||(/Mac/.test(navigator.platform||'')&&navigator.maxTouchPoints>1);
 const android=/Android/i.test(ua);
 const steps=(key)=>'<ol class="uc-install-steps">'+t(key).split('|').map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>';
 let content='';
 if(appInstalled)content='<p class="uc-notice" role="status">'+esc(t('installDone'))+'</p>';
 else{
  if(installPrompt&&!ios)content+='<button type="button" class="button uc-install-button" data-uc-install>'+esc(t('installButton'))+'</button>';
  if(ios)content+=steps('installIos');
  else if(android)content+=steps('installAndroid');
  else content+=steps('installDesktop');
  content+='<p class="uc-hint">'+esc(t('installHint'))+'</p>';
 }
 return '<div class="shell uc"><section class="uc-gate uc-install" aria-labelledby="uc-title"><div class="eyebrow">UWFL · Pay It Forward</div><h1>'+t('title')+'</h1><p class="uc-subtitle">'+esc(t('floorumSubtitle'))+'</p>'+
 '<p class="uc-members"><span class="uc-lock" aria-hidden="true">🔒</span> '+esc(t('membersOnly'))+'</p>'+(tabs||'')+aboutFloorum()+
 '<h2 id="uc-title" class="uc-install-title">'+esc(t('installTitle'))+'</h2><p class="uc-lead">'+esc(t('installIntro'))+'</p>'+content+
 '<p class="uc-directory-link"><a href="#participants">'+esc(t('directory'))+' ↗</a></p></section></div>';
}
function paint(){
 if(!onCommunityTab()||directoryMode)return;
 const main=document.getElementById('main');if(!main)return;
 rendering=true;
 const oldPw=main.querySelector('#uc-set-password');
 const saved=oldPw&&activation?{p:oldPw.password.value,c:oldPw.confirm.value,a:activation}:null;
 main.innerHTML=activation?activationView():!appMode?installView():state.status==='guest'?gate():feedView();
 const newPw=main.querySelector('#uc-set-password');
 if(newPw&&saved&&saved.a===activation){newPw.password.value=saved.p;newPw.confirm.value=saved.c;}
 lastLang=lang();
 rendering=false;
}
// Client-side resize/compress, same approach as the Safari upload fix: JPEG fallback when WebP encoding is unavailable.
async function compress(file){return window.UWFL_COMPRESS_COMMUNITY_PHOTO(file);}

document.addEventListener('submit',async e=>{
 const f=e.target;
 if(f.id==='uc-email-login'){
  e.preventDefault();if(state.busy||!appMode||mailReady!==false)return;
  const number=f.elements.number.value.trim(),email=f.elements.email.value.trim();
  authFields.number=number;authFields.email=email;
  state.busy=true;state.error='';f.querySelector('button[type=submit]').disabled=true;
  try{const out=await call('login_email',{participant_number:number,email},false);token=out.token;try{localStorage.setItem(KEY,token);}catch{}state.status='loading';state.busy=false;await loadFeed();return;}
  catch(err){state.error=err.code==='rate_limited'?t('authLimited'):(!err.code||['service_unavailable','error'].includes(err.code))?t('error'):t('fallbackFailed');}
  state.busy=false;paint();return;
 }
 if(f.id==='uc-login'){
  e.preventDefault();if(state.busy||!appMode)return;
  const identifier=f.elements.identifier.value.trim(),password=f.elements.password.value;
  authFields.identifier=identifier;
  if(!identifier||!password){state.error=t('fillLogin');paint();return;}
  state.busy=true;state.error='';f.querySelector('button[type=submit]').disabled=true;
  try{const out=await call('login',{identifier,password},false);token=out.token;try{localStorage.setItem(KEY,token);}catch{}state.status='loading';state.busy=false;await loadFeed();return;}
  catch(err){state.error=authError(err);}
  state.busy=false;paint();return;
 }
 if(f.id==='uc-request'){
  e.preventDefault();if(state.busy||!appMode)return;
  const number=f.elements.number.value.trim(),email=f.elements.email.value.trim();
  authFields.number=number;authFields.email=email;
  if(!/^#?[0-9]{1,9}$/.test(number)||Number(number.replace('#',''))<1||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){state.error=t('fillActivation');paint();return;}
  state.busy=true;state.error='';authSent=false;f.querySelector('button[type=submit]').disabled=true;
  try{await call('request_activation',{participant_number:number,email},false);authSent=true;}
  catch(err){state.error=authError(err);}
  state.busy=false;paint();return;
 }
 if(f.id==='uc-set-password'){
  e.preventDefault();if(state.busy||!activation||!activation.valid)return;
  const current=activation,password=f.elements.password.value,confirm=f.elements.confirm.value;
  if(Array.from(password).length<10){state.error=t('passwordShort');paint();return;}
  if(password.length>256){state.error=t('passwordLong');paint();return;}
  if(password!==confirm){state.error=t('passwordMismatch');paint();return;}
  state.busy=true;state.error='';f.querySelector('button[type=submit]').disabled=true;
  try{
   const out=await call('set_password',{token:current.token,password,confirm},false);
   state.busy=false;current.token='';current.done=true;current.number=out.me.participant_number;activation=current;saveActivation();
   closeLikers();state.feed=null;state.error='';
   if(appMode){
    token=out.token;try{localStorage.setItem(KEY,token);}catch{}
    activation=null;authView='login';state.status='loading';await loadFeed();return;
   }
   token='';try{localStorage.removeItem(KEY);}catch{}try{sessionStorage.removeItem(KEY);}catch{}
   state.status='guest';paint();return;
  }catch(err){
   state.error=authError(err);
   if(err.code==='invalid_link'){current.valid=false;current.token='';saveActivation();}
  }
  state.busy=false;paint();return;
 }
 if(f.id==='uc-post'){
  e.preventDefault();if(state.busy)return;
  const d=state.draft;d.body=f.body.value;d.kind=composerKind(f);
  if(!d.body.trim()&&!d.photos.length)return;
  state.busy=true;state.error='';paint();
  try{
   const ids=[];
   for(const p of d.photos){if(!p.id){const up=await call('upload',{fileData:p.data,width:p.width,height:p.height});p.id=up.photo_id;}ids.push(p.id);}
   await call('post',{body:d.body,kind:d.kind,photo_ids:ids});
   state.draft={body:'',kind:'post',photos:[]};state.composing=false;state.busy=false;
   await loadFeed();return;
  }catch(err){state.error=message(err);}
  state.busy=false;paint();return;
 }
 if(f.matches('[data-uc-comment-form]')){
  e.preventDefault();const id=f.dataset.ucCommentForm,text=f.body.value.trim();if(!text)return;
  try{await call('comment',{post_id:id,body:text});state.openComments.add(id);await loadFeed();}catch(err){state.notice=message(err);paint();}
 }
});

document.addEventListener('click',async e=>{
 const pushBtn=e.target.closest?.('[data-uc-push]');
 if(pushBtn){e.preventDefault();if(pushBtn.getAttribute('data-uc-push')==='on')enablePush();else disablePush();return;}
 const el=e.target.closest?.('[data-uc-directory],[data-uc-back],[data-uc-compose],[data-uc-cancel],[data-uc-logout],[data-uc-like],[data-uc-comments],[data-uc-report],[data-uc-report-comment],[data-uc-delete],[data-uc-delete-comment],[data-uc-filter],[data-uc-remove-photo],[data-uc-reload],[data-uc-intro],[data-uc-intro-later]');
 if(!el)return;
 e.preventDefault();
  if(el.hasAttribute('data-uc-intro')){state.draft.kind='intro';state.composing=true;state.error='';paint();document.querySelector('#uc-post textarea')?.focus();return;}
 if(el.hasAttribute('data-uc-intro-later')){
  if(state.introBusy)return;
  const current=token;state.introBusy=true;state.introError='';el.disabled=true;
  try{await call('dismiss_intro');if(token===current&&state.feed)state.feed.show_intro_prompt=false;}
  catch(err){if(token===current)state.introError=message(err);}
  state.introBusy=false;if(token!==current)state.introError='';paint();return;
 }
 if(el.hasAttribute('data-uc-compose')){state.composing=true;paint();document.querySelector('#uc-post textarea')?.focus();return;}
 if(el.hasAttribute('data-uc-cancel')){state.composing=false;state.draft={body:'',kind:'post',photos:[]};state.error='';paint();return;}
 if(el.hasAttribute('data-uc-logout')){logout();return;}
 if(el.hasAttribute('data-uc-reload')){loadFeed();return;}
 if(el.dataset.ucFilter){state.filter=el.dataset.ucFilter;paint();return;}
 if(el.dataset.ucRemovePhoto){state.draft.photos.splice(Number(el.dataset.ucRemovePhoto),1);paint();return;}
 if(el.dataset.ucComments){const id=el.dataset.ucComments;state.openComments.has(id)?state.openComments.delete(id):state.openComments.add(id);paint();if(state.openComments.has(id))document.querySelector('[data-uc-comment-form="'+CSS.escape(id)+'"] input')?.focus();return;}
 if(el.dataset.ucLike){
  const id=el.dataset.ucLike,p=state.feed?.posts.find(x=>x.id===id);if(!p||p.busy)return;p.busy=true;
  const was=p.liked;p.liked=!was;p.likes=Math.max(0,p.likes+(was?-1:1));paint();
  try{const out=await call('like',{post_id:id,liked:!was});p.liked=out.liked;p.likes=out.likes;}catch(err){p.liked=was;p.likes=Math.max(0,p.likes+(was?1:-1));state.notice=message(err);}
  p.busy=false;paint();return;
 }
 if(el.dataset.ucReport||el.dataset.ucReportComment){
  const reason=prompt(t('reportPrompt'));if(reason===null)return;
  try{await call('report',el.dataset.ucReport?{post_id:el.dataset.ucReport,reason}:{comment_id:el.dataset.ucReportComment,reason});state.notice=t('reported');}catch(err){state.notice=message(err);}
  paint();return;
 }
 if(el.dataset.ucDelete){if(!confirm(t('confirmRemove')))return;try{await call('delete',{post_id:el.dataset.ucDelete});await loadFeed();}catch(err){state.notice=message(err);paint();}return;}
 if(el.dataset.ucDeleteComment){try{await call('delete',{comment_id:el.dataset.ucDeleteComment});await loadFeed();}catch(err){state.notice=message(err);paint();}}
});

document.addEventListener('change',async e=>{
 const input=e.target;
 if(input.matches?.('#uc-post textarea'))return;
 if(input.matches?.('#uc-post select[name=post_type]')){const form=document.getElementById('uc-post');state.draft.kind=composerKind(form);form.body.placeholder=t(state.draft.kind==='intro'?'introPlaceholder':'placeholder');return;}
 if(!input.matches?.('[data-uc-files]'))return;
 const form=document.getElementById('uc-post');if(form){state.draft.body=form.body.value;state.draft.kind=composerKind(form);}
 const files=[...input.files];state.error='';
 for(const file of files){
  if(state.draft.photos.length>=4){state.error=t('maxPhotos');break;}
  if(/^video\//.test(file.type)){state.error=t('notImage');continue;}
  try{state.draft.photos.push(await compress(file));}catch(err){state.error=err.message==='tooLarge'?t('tooLarge'):t('notImage');}
 }
 paint();
});
document.addEventListener('toggle',e=>{if(e.target.matches?.('[data-uc-about]')&&e.target.isConnected)aboutOpen=e.target.open;},true);
document.addEventListener('input',e=>{if(e.target.matches?.('#uc-post textarea'))state.draft.body=e.target.value;});

function sync(){
 if(!onCommunityTab()){directoryMode=false;return;}
 const main=document.getElementById('main');if(!main)return;
 if(directoryMode){if(!main.querySelector('.uc-back'))showDirectory();return;}
 if(!main.querySelector('.uc')){
  paint();
 }else if(lastLang!==lang())paint();
}
let likersDialog=null,likersRequest=0;
function closeLikers(){
 likersRequest++;
 if(likersDialog){const d=likersDialog;likersDialog=null;if(d.open)d.close();d.remove();}
}
async function showLikers(id){
 closeLikers();
 const request=likersRequest,trigger=document.activeElement;
 const d=document.createElement('dialog');
 d.className='uc-likers';d.setAttribute('aria-labelledby','uc-likers-title');
 d.innerHTML='<div class="uc-likers-head"><h2 id="uc-likers-title">'+esc(t('likedBy'))+'</h2><button type="button" class="uc-likers-close" aria-label="'+esc(t('closeLikers'))+'">×</button></div><div class="uc-likers-body"><p role="status">'+esc(t('loading'))+'</p></div>';
 document.body.appendChild(d);likersDialog=d;
 d.addEventListener('close',()=>{d.remove();if(likersDialog===d){likersDialog=null;likersRequest++;}});
 d.addEventListener('click',e=>{if(e.target===d||e.target.closest('.uc-likers-close'))closeLikers();});
 d.showModal();
 try{
  const out=await call('likers',{post_id:id});
  if(request!==likersRequest||!token)return;
  const list=out.likers||[];
  d.querySelector('.uc-likers-body').innerHTML=list.length?'<ul class="uc-likers-list">'+list.map(l=>'<li>'+avatar(l.name)+'<span><strong>'+esc(l.name)+'</strong> <span class="uc-num">#'+esc(String(l.participant_number).padStart(4,'0'))+'</span></span></li>').join('')+'</ul>':'<p>'+esc(t('noLikes'))+'</p>';
 }catch(err){
  if(!token){closeLikers();state.error=message(err);paint();return;}
  if(request!==likersRequest)return;
  d.querySelector('.uc-likers-body').innerHTML='<p role="alert">'+esc(message(err))+'</p>';
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-uc-likers]');if(!b)return;
 e.preventDefault();showLikers(b.dataset.ucLikers);
});
window.addEventListener('hashchange',()=>{if(likersDialog)closeLikers();});

function repaintInstall(){if(!appMode)paint();}
function modeChanged(){
 const next=installedApp();
 if(next===appMode)return;
 appMode=next;
 if(!appMode){closeLikers();state.feed=null;state.composing=false;paint();return;}
 token=storedSession();
 if(token)loadFeed();else{state.status='guest';paint();}
}
for(const m of displayModes)m?.addEventListener?.('change',modeChanged);
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;repaintInstall();});
window.addEventListener('uwfl:installpromptused',event=>{if(installPrompt&&(!event.detail||event.detail===installPrompt)){installPrompt=null;repaintInstall();}});
window.addEventListener('appinstalled',()=>{installPrompt=null;appInstalled=true;repaintInstall();});
document.addEventListener('click',async e=>{
 const b=e.target.closest?.('[data-uc-install]');if(!b)return;
 e.preventDefault();
 if(!installPrompt){repaintInstall();return;}
 const prompt=installPrompt;installPrompt=null;
 window.dispatchEvent(new CustomEvent('uwfl:installpromptused',{detail:prompt}));
 try{
  const result=await prompt.prompt();
  const choice=result||await prompt.userChoice;
  if(choice?.outcome==='accepted')appInstalled=true;
 }catch{}
 repaintInstall();
});
window.addEventListener('storage',e=>{
 if(e.key!==KEY)return;
 if(!e.newValue&&token)logout();
 else if(e.newValue&&e.newValue!==token){
  closeLikers();token=storedSession();state.feed=null;state.composing=false;state.draft={body:'',kind:'post',photos:[]};
  if(token)loadFeed();else logout();
 }
});
// The main app page does not load production.js, so app-tools does not register its worker here.
window.addEventListener('load',()=>{
 if(location.origin==='https://unitedwoodfloorlayers.com'&&'serviceWorker' in navigator)
  navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(reg=>reg.update()).catch(()=>{});
});

document.addEventListener('input',e=>{
 const el=e.target;
 if(el.matches?.('#uc-login [name=identifier]'))authFields.identifier=el.value;
 if(el.matches?.('#uc-request [name=number],#uc-email-login [name=number]'))authFields.number=el.value;
 if(el.matches?.('#uc-request [name=email],#uc-email-login [name=email]'))authFields.email=el.value;
});
document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-uc-auth]');if(!b)return;
 e.preventDefault();if(state.busy)return;
 const view=b.getAttribute('data-uc-auth');
 state.error='';authSent=false;
 if(view==='retry'){mailReady=null;authConfigStarted=false;paint();return;}
 if(view==='close'){
  activation=null;saveActivation();authView='login';token=storedSession();
  if(appMode&&token){loadFeed();return;}
  state.status='guest';
 }else authView=view;
 paint();
});
window.addEventListener('hashchange',()=>{const value=captureActivation();if(value!==null)verifyActivation(value);});

const mainEl=document.getElementById('main');
if(mainEl)new MutationObserver(()=>{if(!rendering)sync();}).observe(mainEl,{childList:true});
window.addEventListener('hashchange',()=>{directoryMode=false;setTimeout(sync,0);});
document.addEventListener('change',e=>{if(e.target.matches?.('select.language'))setTimeout(sync,0);});
sync();
if(initialActivation!==null)verifyActivation(initialActivation);
if(token)loadFeed();
})();
