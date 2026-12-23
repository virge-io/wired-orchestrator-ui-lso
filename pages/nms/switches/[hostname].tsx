import React, { useEffect, useState } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/router';

import {
    EuiButton,
    EuiFlexGrid,
    EuiFlexItem,
    EuiHealth,
    EuiPageHeader,
    EuiPanel,
    EuiSpacer,
    EuiText,
    EuiTitle,
} from '@elastic/eui';

import {
    NmsCorelink,
    NmsError,
    NmsInterface,
    NmsKeyValueList,
    NmsLive,
    NmsNeighbor,
    NmsSwitchDetail,
    NmsTable,
    NmsTableColumn,
    SubscriptionStatusBadge,
    useNmsFetch,
    useNmsQuery,
} from '@/components/Nms';

const toListItems = (record: Record<string, unknown>) =>
    Object.entries(record).map(([key, value]) => ({
        title: key,
        description:
            value !== null && typeof value === 'object'
                ? JSON.stringify(value)
                : String(value ?? '-'),
    }));

const InfoPanel = ({
    title,
    record,
}: {
    title: string;
    record: Record<string, unknown> | null;
}) => (
    <EuiFlexItem>
        <EuiPanel>
            <EuiTitle size="s">
                <h3>{title}</h3>
            </EuiTitle>
            <EuiSpacer size="s" />
            {record ? (
                <NmsKeyValueList listItems={toListItems(record)} />
            ) : (
                <EuiText size="s">Not present</EuiText>
            )}
        </EuiPanel>
    </EuiFlexItem>
);

const corelinkColumns: NmsTableColumn<NmsCorelink>[] = [
    {
        field: 'description',
        name: 'Corelink',
        render: (description: string, link: NmsCorelink) => (
            <Link href={`/subscriptions/${link.subscription_id}`}>
                {description}
            </Link>
        ),
    },
    { field: 'a_side', name: 'A side' },
    { field: 'b_side', name: 'B side' },
    { field: 'members', name: 'Members' },
];

type InterfaceRow = NmsInterface & { neighbor: string };

const interfaceColumns: NmsTableColumn<InterfaceRow>[] = [
    { field: 'name', name: 'Interface' },
    {
        field: 'oper_status',
        name: 'Oper',
        render: (status: string | null) => (
            <EuiHealth color={status === 'up' ? 'success' : 'danger'}>
                {status ?? 'unknown'}
            </EuiHealth>
        ),
    },
    { field: 'admin_status', name: 'Admin' },
    { field: 'speed', name: 'Speed' },
    { field: 'neighbor', name: 'LLDP neighbour' },
    { field: 'description', name: 'Description' },
];

const toRows = (
    interfaces: NmsInterface[],
    neighbors: Record<string, NmsNeighbor[]>,
): InterfaceRow[] =>
    interfaces
        .map((port) => ({
            ...port,
            neighbor: (neighbors[port.name] ?? [])
                .map(({ hostname, port: remote }) =>
                    [hostname ?? 'unknown', remote].filter(Boolean).join(' '),
                )
                .join(', '),
        }))
        .sort((a, b) =>
            a.name.localeCompare(b.name, undefined, { numeric: true }),
        );

export const NmsSwitchDetailPage = () => {
    const router = useRouter();
    const hostname = router.query.hostname as string | undefined;
    const path = `/switches/${encodeURIComponent(hostname ?? '')}`;
    const { data, error, isLoading } = useNmsQuery<NmsSwitchDetail>(path);
    const nmsFetch = useNmsFetch();
    const [startError, setStartError] = useState<string>();
    const [polling, setPolling] = useState(false);
    const {
        data: live,
        error: liveError,
        refetch: refetchLive,
    } = useNmsQuery<NmsLive>(`${path}/live`, polling ? 2000 : undefined);
    const refreshing = live?.refreshing ?? false;

    // LSO answers later, so ask again until it is done
    useEffect(() => setPolling(refreshing), [refreshing]);

    const refreshLive = () => {
        setStartError(undefined);
        nmsFetch<NmsLive>(`${path}/live`, { method: 'POST' })
            .then(refetchLive)
            .catch((e: Error) => setStartError(e.message));
    };

    if (!hostname) return null;

    return (
        <>
            <EuiPageHeader
                pageTitle={hostname}
                rightSideItems={
                    data
                        ? [
                              <SubscriptionStatusBadge
                                  key="status"
                                  status={String(data.wfo.status)}
                              />,
                          ]
                        : []
                }
            />
            <EuiSpacer />
            <NmsError error={error} />
            {isLoading && <EuiText>Loading...</EuiText>}
            {data && (
                <>
                    <EuiFlexGrid columns={2}>
                        <InfoPanel title="WFO" record={data.wfo} />
                        <InfoPanel title="NetBox" record={data.netbox} />
                    </EuiFlexGrid>
                    <EuiSpacer />
                    <EuiTitle size="s">
                        <h3>Corelinks</h3>
                    </EuiTitle>
                    <NmsTable
                        items={data.corelinks}
                        columns={corelinkColumns}
                        noItemsMessage="No corelinks"
                    />
                </>
            )}
            <EuiSpacer />
            <EuiTitle size="s">
                <h3>Live data</h3>
            </EuiTitle>
            <EuiSpacer size="s" />
            <EuiButton
                iconType="refresh"
                isLoading={refreshing}
                isDisabled={data?.wfo.status !== 'active'}
                onClick={refreshLive}
            >
                Refresh live data
            </EuiButton>
            <EuiText size="s" color="subdued">
                {live?.data
                    ? `Read from the switch at ${new Date(live.data.fetched_at).toLocaleString()}`
                    : 'Never read from the switch'}
            </EuiText>
            <NmsError error={startError ?? live?.error ?? liveError} />
            {live?.data && (
                <>
                    <EuiSpacer />
                    <NmsTable
                        items={toRows(
                            live.data.interfaces,
                            live.data.neighbors,
                        )}
                        columns={interfaceColumns}
                        tableLayout="auto"
                    />
                </>
            )}
        </>
    );
};

export default NmsSwitchDetailPage;
