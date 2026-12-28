import React from 'react';

/**
 * Names given by a scanner, such as "Thorax_ap-lat/erect": they may break after
 * a joining mark, so a word is not cut in two while there is a better place.
 */
export function Words({ text }: { text: string }) {
  return (
    <>
      {text.split(/(?<=[_/\-^])/).map((part, i) => (
        <React.Fragment key={i}>
          {i > 0 && <wbr />}
          {part}
        </React.Fragment>
      ))}
    </>
  );
}
