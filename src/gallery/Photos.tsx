import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Staple } from '../paper/Sheet';
import { Icon } from '../ui/Icon';

interface Picture {
  image: string;
  alt: string;
}
const OpenImage = createContext<((picture: Picture) => void) | null>(null);

export function Photos({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [picture, setPicture] = useState<Picture>();
  // Mount the selected image before the browser measures and focuses the dialog.
  useEffect(() => {
    if (picture) dialog.current?.showModal();
  }, [picture]);

  return (
    <OpenImage.Provider value={setPicture}>
      {children}
      <dialog
        ref={dialog}
        className="viewer"
        aria-label="Image preview"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <button className="close" aria-label="Close image" onClick={() => dialog.current?.close()}>
          <Icon name="close" />
        </button>
        {picture && (
          <img key={picture.image} src={picture.image} alt={picture.alt} draggable={false} />
        )}
      </dialog>
    </OpenImage.Provider>
  );
}

export function Photo({
  image,
  alt,
  focus,
  portrait = false,
}: Picture & { focus?: string; portrait?: boolean }) {
  const open = useContext(OpenImage);
  if (!open) throw new Error('Photo needs a Photos provider');
  const src = image.startsWith('data:') ? image : 'images/' + image;
  return (
    <button
      className={portrait ? 'photo-print' : 'picture'}
      aria-haspopup="dialog"
      aria-label={'Enlarge ' + alt}
      onClick={() => open({ image: src, alt })}
    >
      <img
        style={{ objectPosition: focus }}
        src={src}
        alt={alt}
        draggable={false}
        loading={portrait ? 'eager' : 'lazy'}
      />
      {portrait && <Staple />}
    </button>
  );
}
