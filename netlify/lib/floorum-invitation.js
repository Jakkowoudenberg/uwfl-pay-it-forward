// Invitation used in the English artwork approval message.
'use strict';
const mail=require('./community-mail');
function floorumInvitation(passwordMode=mail.passwordMode()){
 const login=passwordMode
  ? 'Enter your participant number and registered email address to request your activation link, or log in with your password if you have already activated your account.'
  : 'For now, log in with your participant number and registered email address.';
 return 'UWFL has a members-only community, the UWFL Floorum, in the UWFL app. We would love for you to meet other makers and share your work! Install the app from https://unitedwoodfloorlayers.com and open the Floorum tab. '+login+' Then briefly introduce yourself to the group.';
}
module.exports={floorumInvitation};
