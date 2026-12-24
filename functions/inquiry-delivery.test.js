const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { submitQuestionnaire } = require('./inquiry-delivery');
const { sendInquiryEmail } = require('./inquiry-email');
const nodemailer = require('nodemailer');

const form = {
  id: randomBytes(16).toString('hex'),
  primaryName: 'Fixture Family',
  email: 'visitor@example.test',
  phone: '5550100',
  location: 'Fixture Town',
  homeSummary: 'Unique private fixture',
  interest: 'puppy',
  sexPreference: 'no-preference',
  colorPreference: 'sable',
  previousSheltieOwnership: 'no',
  returnToBreederAgreement: true,
  breedingContractAcknowledgement: true,
  website: '',
};

test('rejects invalid data before recording or sending anything', async () => {
  for (const changes of [
    { id: form.email },
    { website: 'filled' },
    { email: 'multiple@example.test,another@example.test' },
    { interest: 'invalid' },
    { homeSummary: 'x'.repeat(601) },
    { returnToBreederAgreement: false },
  ]) {
    await assert.rejects(
      submitQuestionnaire({ ...form, ...changes }, null, assert.fail),
      { code: 'invalid-argument' },
    );
  }
});

test('sends the form only to the configured mailbox, with the visitor as Reply-To', async (t) => {
  let message;
  t.mock.method(nodemailer, 'createTransport', () => ({
    sendMail: async (mail) => {
      message = mail;
    },
  }));
  const config = {
    host: 'smtp.test',
    port: 587,
    user: 'test',
    pass: 'test',
    from: 'site@example.test',
    to: 'owner@example.test',
  };
  await sendInquiryEmail(
    { ...form, to: 'other@example.test' },
    JSON.stringify(config),
  );
  assert.equal(message.to, config.to);
  assert.equal(message.replyTo.address, form.email);
  assert.ok(message.text.includes(form.homeSummary));
  assert.ok(message.html.includes(form.primaryName));
  assert.ok(!JSON.stringify(message).includes(form.id));
  assert.ok(!message.subject.includes(form.primaryName));
});

test(
  'delivery receipts are allowlisted, deduplicate retries and redact provider failures',
  {
    skip: !process.env.FIRESTORE_EMULATOR_HOST,
  },
  async () => {
    const { initializeApp, deleteApp } = require('firebase-admin/app');
    const { getFirestore } = require('firebase-admin/firestore');
    const app = initializeApp(
      { projectId: 'demo-aspenleafshelties' },
      'mail-test',
    );
    const db = getFirestore(app);
    try {
      for (const code of ['success', 'EAUTH', 'ETIMEDOUT']) {
        const data = { ...form, id: randomBytes(16).toString('hex') };
        const receipt = db.collection('inquiryReceipts').doc(data.id);
        let sends = 0;
        const send = async () => {
          sends++;
          if (code !== 'success')
            throw Object.assign(new Error(form.homeSummary + form.email), {
              code,
            });
        };
        if (code === 'success') {
          await Promise.allSettled([
            submitQuestionnaire(data, db, send),
            submitQuestionnaire(data, db, send),
          ]);
          await submitQuestionnaire(data, db, send);
        } else {
          await assert.rejects(submitQuestionnaire(data, db, send), {
            code: code === 'EAUTH' ? 'unavailable' : 'failed-precondition',
          });
        }
        const stored = (await receipt.get()).data();
        assert.equal(sends, 1);
        assert.equal(
          stored.status,
          { success: 'accepted', EAUTH: 'failed', ETIMEDOUT: 'unknown' }[code],
        );
        const fields = ['attempts', 'expiresAt', 'status', 'updatedAt'];
        if (code !== 'success') fields.push('failure');
        assert.deepEqual(Object.keys(stored).sort(), fields.sort());
        assert.equal(stored.attempts, 1);
        assert.ok(stored.expiresAt.toMillis() > Date.now());
        assert.ok(!JSON.stringify(stored).includes(form.homeSummary));
        assert.ok(!JSON.stringify(stored).includes(form.email));
        if (code === 'EAUTH') {
          await submitQuestionnaire(data, db, async () => {
            sends++;
          });
          const retried = (await receipt.get()).data();
          assert.equal(retried.status, 'accepted');
          assert.equal(retried.attempts, 2);
          assert.equal(retried.failure, undefined);
        }
        if (code === 'ETIMEDOUT') {
          await assert.rejects(submitQuestionnaire(data, db, send), {
            code: 'failed-precondition',
          });
          assert.equal(sends, 1);
        }
      }
    } finally {
      await deleteApp(app);
    }
  },
);
