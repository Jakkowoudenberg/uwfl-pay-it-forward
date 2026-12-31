/**
 * Extension for the EXISTING UWFL Google Apps Script mail service.
 * Add this code as a new file in that project.
 * Insert at the beginning of the existing doPost(e):
 *
 *   var communityMail = handleCommunityActivation(e);
 *   if (communityMail) return communityMail;
 *
 * Deploy a new version of the existing web app deployment, keeping its URL.
 * Then set COMMUNITY_MAIL_READY to true in netlify/lib/community-mail.js and deploy.
 * Existing registration, panel and contact messages continue through the original handler.
 */
function handleCommunityActivation(e) {
  var data;
  try { data = JSON.parse(e.postData.contents); } catch (ignore) { return null; }
  if (!data || data.type !== 'community_activation') return null;

  function result(value) {
    return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
  }
  try {
    var origin = String(data.origin || '');
    var ticket = String(data.ticket || '');
    var allowed = origin === 'https://unitedwoodfloorlayers.com' ||
      /^https:[/][/]deploy-preview-[0-9]+--unitedwoodfloorlayers[.]netlify[.]app$/.test(origin);
    if (!allowed || !/^[A-Za-z0-9_-]{43}$/.test(ticket)) return result({ok:false});

    // Only a message previously created by the UWFL server can be sent, once.
    var response = UrlFetchApp.fetch(origin + '/.netlify/functions/community', {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({action:'claim_activation_mail', ticket:ticket}),
      muteHttpExceptions: true,
      followRedirects: false
    });
    if (response.getResponseCode() !== 200) return result({ok:false});
    var mail = JSON.parse(response.getContentText());
    if (!mail.ok || !mail.to || !mail.subject || !mail.text) return result({ok:false});

    GmailApp.sendEmail(mail.to, mail.subject, mail.text, {
      name: 'United Wood Floor Layers',
      htmlBody: mail.html
    });
    return result({ok:true, kind:'community_activation'});
  } catch (error) {
    return result({ok:false});
  }
}
