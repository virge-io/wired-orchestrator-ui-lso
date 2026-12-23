import React from 'react';

import Link from 'next/link';

import { EuiPageHeader, EuiSpacer } from '@elastic/eui';

import {
    NetboxStatusBadge,
    NmsError,
    NmsSwitch,
    NmsTable,
    NmsTableColumn,
    SubscriptionStatusBadge,
    useNmsQuery,
} from '@/components/Nms';

const columns: NmsTableColumn<NmsSwitch>[] = [
    {
        field: 'hostname',
        name: 'Hostname',
        render: (hostname: string) => (
            <Link href={`/nms/switches/${encodeURIComponent(hostname)}`}>
                {hostname}
            </Link>
        ),
    },
    { field: 'role', name: 'Role' },
    { field: 'site', name: 'Site' },
    { field: 'mgmt_ip', name: 'Mgmt IP' },
    {
        field: 'netbox_status',
        name: 'NetBox',
        render: (status: string | null) => (
            <NetboxStatusBadge status={status} />
        ),
    },
    {
        field: 'status',
        name: 'Management',
        render: (status: string) => <SubscriptionStatusBadge status={status} />,
    },
    { field: 'os_version', name: 'Junos' },
    {
        field: 'subscription_id',
        name: 'Subscription',
        render: (id: string) => (
            <Link href={`/subscriptions/${id}`}>{id.slice(0, 8)}</Link>
        ),
    },
];

export const NmsSwitchesPage = () => {
    const { data, error, isLoading } = useNmsQuery<NmsSwitch[]>('/switches');

    return (
        <>
            <EuiPageHeader pageTitle="Switches" />
            <EuiSpacer />
            <NmsError error={error} />
            <NmsTable
                items={data ?? []}
                columns={columns}
                loading={isLoading}
                tableLayout="auto"
            />
        </>
    );
};

export default NmsSwitchesPage;
