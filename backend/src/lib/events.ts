import { EventEmitter } from 'node:events';

export const USER_VERIFICATION_REQUESTED = 'USER_VERIFICATION_REQUESTED';
export const USER_PASSWORD_RESET_REQUESTED = 'USER_PASSWORD_RESET_REQUESTED';

interface UserVerificationPayload {
  email: string;
  name: string;
  verifyUrl: string;
}

interface UserPasswordResetPayload {
  email: string;
  name: string;
  otp: string;
}

interface AppEvents {
  [USER_VERIFICATION_REQUESTED]: [UserVerificationPayload];
  [USER_PASSWORD_RESET_REQUESTED]: [UserPasswordResetPayload];
}

class TypedEventEmitter extends EventEmitter {
  emit<K extends keyof AppEvents>(event: K, ...args: AppEvents[K]): boolean {
    return super.emit(event as string, ...args);
  }

  on<K extends keyof AppEvents>(event: K, listener: (...args: AppEvents[K]) => void): this {
    return super.on(event as string, listener);
  }
}

export const events = new TypedEventEmitter();
