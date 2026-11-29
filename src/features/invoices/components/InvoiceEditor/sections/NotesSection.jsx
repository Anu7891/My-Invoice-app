import React from 'react';
import { StickyNote } from 'lucide-react';
import Card from 'components/ui/Card';

/** Optional note printed under the items. */
const NotesSection = ({ bind, hasNotes }) => (
  <Card
    icon={StickyNote}
    title="Notes"
    subtitle="Optional — printed below the items"
    collapsible
    defaultOpen={hasNotes}
  >
    <textarea rows="3" {...bind('notes')} placeholder="e.g. Thank you for your business" />
  </Card>
);

export default NotesSection;
