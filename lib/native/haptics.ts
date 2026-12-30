import { isNativeApp } from './platform';

async function nativeImpact(style: 'light' | 'medium' | 'heavy', notify?: 'success' | 'warning' | 'error'): Promise<boolean> {
  if (!isNativeApp()) return false;
  try {
    const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics');
    if (notify) {
      const type =
        notify === 'success'
          ? NotificationType.Success
          : notify === 'warning'
          ? NotificationType.Warning
          : NotificationType.Error;
      await Haptics.notification({ type });
      return true;
    }
    const impact =
      style === 'light' ? ImpactStyle.Light : style === 'heavy' ? ImpactStyle.Heavy : ImpactStyle.Medium;
    await Haptics.impact({ style: impact });
    return true;
  } catch {
    return false;
  }
}

function webVibrate(pattern: number | number[]): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // La vibración es opcional.
  }
}

export async function hapticTap(): Promise<void> {
  if (await nativeImpact('light')) return;
  webVibrate(12);
}

export async function hapticSelect(): Promise<void> {
  if (await nativeImpact('medium')) return;
  webVibrate(20);
}

export async function hapticSuccess(): Promise<void> {
  if (await nativeImpact('medium', 'success')) return;
  webVibrate([20, 40, 30]);
}

export async function hapticWarning(): Promise<void> {
  if (await nativeImpact('medium', 'warning')) return;
  webVibrate([40, 60, 40]);
}

export async function hapticError(): Promise<void> {
  if (await nativeImpact('heavy', 'error')) return;
  webVibrate([60, 50, 60, 50, 60]);
}
