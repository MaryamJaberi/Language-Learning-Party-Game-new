import React, { Suspense, lazy, useEffect, useState } from 'react';

/**
 * پنجره‌های سنگین و کم‌استفاده (نقشهٔ دورهمی‌ها با Google Maps، پروفایل، مربی هوش مصنوعی)
 * فقط وقتی دانلود می‌شوند که کاربر برای اولین بار بازشان کند.
 * این‌طور کسی که فقط بازی می‌کند، حدود ۲۰۰ کیلوبایت کد کمتر می‌گیرد.
 * بعد از اولین باز شدن، پنجره سوار می‌ماند تا حالتش (مثلاً گفت‌وگو) گم نشود.
 */
function lazyModal<P extends { isOpen: boolean }>(load: () => Promise<React.ComponentType<P>>) {
  const Inner = lazy(() => load().then((C) => ({ default: C })));
  return function LazyModal(props: P) {
    const [wanted, setWanted] = useState(props.isOpen);
    useEffect(() => { if (props.isOpen) setWanted(true); }, [props.isOpen]);
    if (!wanted) return null;
    return (
      <Suspense fallback={null}>
        <Inner {...props} />
      </Suspense>
    );
  };
}

type Props<T extends React.JSXElementConstructor<any>> = React.ComponentProps<T>;

export const MeetupMapModal = lazyModal<Props<typeof import('./MeetupMapModal').MeetupMapModal>>(
  () => import('./MeetupMapModal').then((m) => m.MeetupMapModal),
);
export const UserProfileModal = lazyModal<Props<typeof import('./UserProfileModal').UserProfileModal>>(
  () => import('./UserProfileModal').then((m) => m.UserProfileModal),
);
export const AICoachChatModal = lazyModal<Props<typeof import('./AICoachChatModal').AICoachChatModal>>(
  () => import('./AICoachChatModal').then((m) => m.AICoachChatModal),
);
