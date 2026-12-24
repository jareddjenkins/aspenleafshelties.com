// Run after the old writer is closed and its notification trigger has drained.
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { FieldPath, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    project: { type: 'string' },
    apply: { type: 'boolean', default: false },
  },
});
if (!values.project)
  throw new Error('Supply --project <project-id>. Default mode is a dry run.');
const app = initializeApp({ projectId: values.project });
const db = getFirestore(app);
try {
  const totals = { eligibleReceipts: 0, expiredConfirmed: 0, unconfirmed: 0 };
  const query = db
    .collection('inquiries')
    .select('notification.status', 'notification.sentAt')
    .orderBy(FieldPath.documentId())
    .limit(200);
  let cursor;
  for (;;) {
    const page = await (cursor ? query.startAfter(cursor) : query).get();
    if (page.empty) break;
    const batch = db.batch();
    for (const doc of page.docs) {
      const when = doc.get('notification.sentAt');
      if (
        doc.get('notification.status') === 'sent' &&
        when instanceof Timestamp
      ) {
        const expiresAt = Timestamp.fromMillis(when.toMillis() + 30 * 86400000);
        if (expiresAt.toMillis() > Date.now()) {
          totals.eligibleReceipts++;
          if (values.apply) {
            batch.create(db.collection('inquiryReceipts').doc(), {
              status: 'accepted',
              updatedAt: when,
              expiresAt,
            });
          }
        } else totals.expiredConfirmed++;
      } else totals.unconfirmed++;
      if (values.apply)
        batch.delete(doc.ref, { lastUpdateTime: doc.updateTime });
    }
    if (values.apply) await batch.commit();
    cursor = page.docs.at(-1);
  }
  console.log(values.apply ? 'Applied' : 'Dry run', totals);
} catch {
  console.error(
    'Cleanup did not finish. Check project access and rerun the dry run. Completed batches are safe to resume.',
  );
  process.exitCode = 1;
} finally {
  await deleteApp(app);
}
