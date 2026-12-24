const { FieldValue, Timestamp } = require('firebase-admin/firestore');
const { HttpsError } = require('firebase-functions/v2/https');
const logger = require('firebase-functions/logger');

const RECEIPT_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

function textBetween(value, min, max) {
  return (
    typeof value === 'string' &&
    value.length <= max &&
    value.trim().length >= min
  );
}

function validSubmission(data) {
  return (
    data &&
    typeof data.id === 'string' &&
    /^[a-f0-9]{32}$/.test(data.id) &&
    textBetween(data.primaryName, 2, 80) &&
    textBetween(data.location, 2, 80) &&
    textBetween(data.phone, 7, 30) &&
    textBetween(data.email, 3, 120) &&
    /^[^\s@<>,;:"\\]+@[^\s@<>,;:"\\]+\.[^\s@<>,;:"\\]+$/.test(
      data.email.trim(),
    ) &&
    textBetween(data.homeSummary, 0, 600) &&
    data.website === '' &&
    ['puppy', 'adult', 'either'].includes(data.interest) &&
    ['no-preference', 'male', 'female'].includes(data.sexPreference) &&
    ['no-preference', 'sable', 'blue-merle', 'tri-color-black'].includes(
      data.colorPreference,
    ) &&
    ['yes', 'no'].includes(data.previousSheltieOwnership) &&
    data.returnToBreederAgreement === true &&
    data.breedingContractAcknowledgement === true
  );
}

// Only retry an SMTP submission when the provider definitely did not accept it.
function mailFailure(error) {
  if (error?.code === 'MAIL_CONFIG') return 'configuration';
  if (error?.code === 'EAUTH') return 'smtp_auth';
  if (error?.code === 'EDNS' || error?.code === 'ECONNREFUSED')
    return 'connection';
  if (error?.responseCode >= 400 && error.responseCode <= 599)
    return 'rejected';
  return 'unconfirmed';
}

async function submitQuestionnaire(data, db, send) {
  if (!validSubmission(data))
    throw new HttpsError('invalid-argument', 'Check the questionnaire fields.');
  const receipt = db.collection('inquiryReceipts').doc(data.id);
  let previous;
  try {
    previous = await db.runTransaction(async (tx) => {
      const snapshot = await tx.get(receipt);
      const status = snapshot.get('status');
      if (snapshot.exists && status !== 'failed') return status;
      tx.set(receipt, {
        status: 'sending',
        attempts: (snapshot.get('attempts') || 0) + 1,
        updatedAt: FieldValue.serverTimestamp(),
        expiresAt: Timestamp.fromMillis(Date.now() + RECEIPT_LIFETIME_MS),
      });
      return 'reserved';
    });
  } catch {
    throw new HttpsError('unavailable', 'Unable to start delivery.');
  }
  if (previous === 'accepted') return;
  if (previous !== 'reserved')
    throw new HttpsError('failed-precondition', 'Delivery is unconfirmed.');

  let failure;
  try {
    await send(data);
  } catch (error) {
    failure = mailFailure(error);
  }
  const status = !failure
    ? 'accepted'
    : failure === 'unconfirmed'
      ? 'unknown'
      : 'failed';
  try {
    await receipt.update({
      status,
      updatedAt: FieldValue.serverTimestamp(),
      ...(failure ? { failure } : {}),
    });
  } catch {
    // An unfinished reservation still prevents another send after a lost acknowledgement.
    logger.error('Inquiry receipt update failed.', { status });
  }
  if (status === 'unknown')
    throw new HttpsError('failed-precondition', 'Delivery is unconfirmed.');
  if (status === 'failed')
    throw new HttpsError(
      'unavailable',
      'The mail service could not accept the questionnaire.',
    );
}

module.exports = { submitQuestionnaire };
