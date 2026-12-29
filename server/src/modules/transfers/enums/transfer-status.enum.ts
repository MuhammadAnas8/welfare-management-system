export enum TransferStatus {
  /** A branch asked for funds and Head Office has not picked who sends them */
  REQUESTED = 'requested',
  /** Sent, on the way */
  PENDING = 'pending',
  RECEIVED = 'received',
  REJECTED = 'rejected',
}
