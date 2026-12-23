import React from 'react';

import { EuiBadge } from '@elastic/eui';

export const NetboxStatusBadge = ({ status }: { status?: string | null }) => (
    <EuiBadge color={status === 'active' ? 'primary' : 'default'}>
        {status ?? 'not in NetBox'}
    </EuiBadge>
);

export const SubscriptionStatusBadge = ({ status }: { status: string }) => (
    <EuiBadge color={status === 'active' ? 'success' : 'warning'}>
        {status}
    </EuiBadge>
);

export const NmsError = ({ error }: { error?: string }) =>
    error ? <EuiBadge color="danger">Error: {error}</EuiBadge> : null;
