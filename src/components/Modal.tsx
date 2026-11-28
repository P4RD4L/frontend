import React from "react";

type propTypes = {
  openModal: boolean;
  onClose: () => void;
  children: React.ReactNode;
};

const Modal: React.FC<propTypes> = ({ openModal, onClose, children }) => {
  // Handle ESC key to close modal
  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (openModal) {
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [openModal, onClose]);

  return (
    <div className={`fixed inset-0 flex justify-center items-center
    transition-colors ${openModal ? "visible bg-black/60" : "invisible"}`}
      onClick={onClose}>
      <div
        className={`bg-white rounded-lg shadow p-6
        transition-all max-w-md
        ${openModal ? "scale-100 opacity-100" : "scale-110 opacitiy-0"}`}
        onClick={(e) => e.stopPropagation()}>

        <button
          className="absolute top-2 right-2 py-1 px-2
            border border-neutral-200 rounded-md text-gray-400
            bg-white hover:bg-gray-50 hover:text-gray-600"
          onClick={onClose}>X</button>
        {children}
      </div>
    </div>
  );
};

export default Modal;