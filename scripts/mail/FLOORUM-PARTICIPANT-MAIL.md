# Floorum in participant welcome emails

Approving a registration in `netlify/lib/review.js` does not send an email.
The initial registration notification calls the existing external Google Apps Script,
which sends the welcome email while the registration is still pending.

No code should send an additional email as a workaround.

Once the owner shares the Apps Script, add the appropriate paragraph below to the
existing welcome template for each language. If adding it to the initial welcome email,
keep the introductory condition "Once your registration is approved".

## en
Once your registration is approved, we would love to welcome you to UWFL's members-only community, the UWFL Floorum, in the UWFL app! Install the app from https://unitedwoodfloorlayers.com, open the Floorum tab, and log in with your participant number and registered email address for now. Then briefly introduce yourself to the group.

## nl
Zodra je inschrijving is goedgekeurd, heten we je van harte welkom in de besloten community van UWFL, het UWFL Floorum in de UWFL-app! Installeer de app via https://unitedwoodfloorlayers.com, open het tabblad Floorum en log voorlopig in met je deelnemersnummer en geregistreerde e-mailadres. Stel je daarna kort voor aan de groep.

## de
Sobald deine Anmeldung genehmigt ist, heißen wir dich herzlich in der UWFL-Community für Mitglieder willkommen: dem UWFL Floorum in der UWFL-App! Installiere die App über https://unitedwoodfloorlayers.com, öffne den Tab Floorum und melde dich vorerst mit deiner Teilnehmernummer und deiner registrierten E-Mail-Adresse an. Stell dich danach der Gruppe kurz vor.

## fr
Une fois votre inscription approuvée, nous serons ravis de vous accueillir dans la communauté réservée aux membres d’UWFL, le UWFL Floorum, dans l’application UWFL ! Installez l’application depuis https://unitedwoodfloorlayers.com, ouvrez l’onglet Floorum et connectez-vous pour le moment avec votre numéro de participant et votre adresse e-mail enregistrée. Présentez-vous ensuite brièvement au groupe.

## es
Cuando se apruebe tu inscripción, nos encantará darte la bienvenida a la comunidad exclusiva para miembros de UWFL, el UWFL Floorum, en la aplicación de UWFL. Instala la aplicación desde https://unitedwoodfloorlayers.com, abre la pestaña Floorum e inicia sesión, por ahora, con tu número de participante y tu correo electrónico registrado. Después, preséntate brevemente al grupo.

## it
Una volta approvata la tua iscrizione, saremo felici di accoglierti nella community riservata ai membri di UWFL, il UWFL Floorum nell’app UWFL! Installa l’app da https://unitedwoodfloorlayers.com, apri la scheda Floorum e accedi per ora con il tuo numero di partecipante e il tuo indirizzo email registrato. Poi presentati brevemente al gruppo.

## pt
Assim que a sua inscrição for aprovada, teremos muito gosto em recebê-lo na comunidade exclusiva para membros da UWFL, o UWFL Floorum, na aplicação UWFL! Instale a aplicação através de https://unitedwoodfloorlayers.com, abra o separador Floorum e inicie sessão, por agora, com o seu número de participante e endereço de e-mail registado. Depois, apresente-se brevemente ao grupo.

## pl
Gdy Twoja rejestracja zostanie zatwierdzona, serdecznie zapraszamy do społeczności UWFL dostępnej tylko dla członków, czyli UWFL Floorum w aplikacji UWFL! Zainstaluj aplikację ze strony https://unitedwoodfloorlayers.com, otwórz kartę Floorum i na razie zaloguj się numerem uczestnika oraz zarejestrowanym adresem e-mail. Następnie krótko przedstaw się grupie.

When COMMUNITY_MAIL_READY is enabled, update these external instructions to describe
email activation. Newly generated artwork approval messages in
`netlify/lib/approval-message.js` adapt their login instructions automatically.
