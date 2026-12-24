const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { defineSecret } = require('firebase-functions/params');
const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https');
const { parsePedigree } = require('./pedigree');
const { submitQuestionnaire } = require('./inquiry-delivery');
const { sendInquiryEmail } = require('./inquiry-email');

initializeApp();

const inquiryEmailConfig = defineSecret('INQUIRY_EMAIL_CONFIG');
exports.submitInquiry = onCall(
  { region: 'us-central1', secrets: [inquiryEmailConfig] },
  (request) => submitQuestionnaire(
    request.data,
    getFirestore(),
    (inquiry) => sendInquiryEmail(inquiry, inquiryEmailConfig.value()),
  ),
);

exports.previewPedigree = onCall({ region: 'us-central1' }, (request) => {
  const editors = ['jareddjenkins@gmail.com', 'aspenleafshelties@gmail.com'];
  if (!editors.includes(request.auth?.token.email)) {
    throw new HttpsError('permission-denied', 'Sign in with an editor account.');
  }
  try {
    return parsePedigree(request.data?.html);
  } catch (error) {
    throw new HttpsError('invalid-argument', error.message);
  }
});

const { profilePage } = require('./profile-page');

exports.profilePage = onRequest(
  { region: 'us-central1' },
  profilePage(async (collection, id) => {
    const snapshot = await getFirestore().collection(collection).doc(id).get();
    return snapshot.data();
  }),
);
