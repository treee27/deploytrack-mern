import Modal from './Modal';

export default function ConfirmDialog({ open, title = 'Confirm action', message, onCancel, onConfirm, loading = false }) {
  return (
    <Modal open={open} title={title} onClose={onCancel} className="confirm-dialog">
      <p>{message}</p>
      <div className="dialog-actions">
        <button type="button" className="button-secondary" onClick={onCancel} disabled={loading}>Cancel</button>
        <button type="button" className="button-danger" onClick={onConfirm} disabled={loading}>
          {loading ? 'Deleting...' : 'Delete'}
        </button>
      </div>
    </Modal>
  );
}
