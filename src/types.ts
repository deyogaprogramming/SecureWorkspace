export type UserRole = 'Super Admin' | 'Workflow Editor' | 'Data Viewer';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: 'Active' | 'Inactive';
  avatar?: string;
}

export type TriggerType = 'on_new_row' | 'on_schedule' | 'manual';
export type ActionType = 'encrypt_and_sync' | 'send_notification' | 'run_apps_script';

export interface Workflow {
  id: string;
  name: string;
  spreadsheetId: string;
  spreadsheetName: string;
  sheetName: string;
  triggerType: TriggerType;
  actionType: ActionType;
  status: 'Active' | 'Inactive';
  lastRun: string;
  rowsProcessed: number;
  encryptedColumns: string[];
  createdAt: string;
}

export interface WorkflowLog {
  id: string;
  timestamp: string;
  workflowId: string;
  workflowName: string;
  status: 'Success' | 'Failed';
  message: string;
  payloadSize: number;
  dataSample?: string;
  decryptedSample?: string;
}

export interface EncryptionKey {
  id: string;
  alias: string;
  algorithm: string;
  createdAt: string;
  isDefault: boolean;
  value: string; // Symmetric passphrase, used client-side only
}

export interface PerformanceStats {
  date: string;
  runs: number;
  success: number;
  failed: number;
  avgTimeMs: number;
}

export interface InstantNotification {
  id: string;
  timestamp: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
}
