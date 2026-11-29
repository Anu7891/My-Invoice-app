import React from 'react';

const LISTS = [
  ['dl-titles', 'titles'],
  ['dl-places', 'places'],
  ['dl-delivered', 'deliveredTo'],
  ['dl-trucks', 'trucks'],
  ['dl-labels', 'extraLabels'],
];

/** <datalist> autocomplete sources used by inputs with list="dl-…". */
const SuggestionLists = ({ suggestions }) =>
  LISTS.map(([id, key]) => (
    <datalist key={id} id={id}>
      {(suggestions[key] || []).map((v) => (
        <option key={v} value={v} />
      ))}
    </datalist>
  ));

export default SuggestionLists;
