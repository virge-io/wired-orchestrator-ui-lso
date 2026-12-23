import { useCallback, useContext, useEffect, useState } from 'react';

import { useSession } from 'next-auth/react';

import {
    OrchestratorConfigContext,
    WfoSession,
} from '@orchestrator-ui/orchestrator-ui-components';

export type NmsSwitch = {
    subscription_id: string;
    status: string;
    hostname: string;
    role: string;
    site: string;
    mgmt_ip: string;
    serial: string;
    model: string;
    netbox_id: number | null;
    netbox_status: string | null;
    os_version: string | null;
};

export type NmsCorelink = {
    subscription_id: string;
    description: string;
    a_side: string;
    b_side: string;
    members: number;
};

export type NmsSwitchDetail = {
    wfo: Record<string, unknown>;
    netbox: Record<string, unknown>;
    corelinks: NmsCorelink[];
};

export type NmsInterface = {
    name: string;
    admin_status: string | null;
    oper_status: string | null;
    description: string | null;
    speed: string | null;
};

export type NmsNeighbor = { hostname: string | null; port: string | null };

export type NmsLiveData = {
    fetched_at: string;
    facts: Record<string, unknown>;
    interfaces: NmsInterface[];
    neighbors: Record<string, NmsNeighbor[]>;
};

/** What LSO last read from a switch, and whether it is reading now. */
export type NmsLive = {
    data: NmsLiveData | null;
    refreshing: boolean;
    error: string | null;
};

/** The reason the API gives, or else the HTTP status. */
const errorMessage = async (response: Response): Promise<string> => {
    const body = await response.json().catch(() => undefined);
    const reason = body?.validation_errors?.[0]?.msg ?? body?.detail;
    return typeof reason === 'string'
        ? reason
        : `${response.status} ${response.statusText}`;
};

/** Returns a fetch function for the /api/nms router (same origin as the orchestrator REST API). */
export const useNmsFetch = () => {
    const { orchestratorApiBaseUrl } = useContext(OrchestratorConfigContext);
    const { data: session } = useSession();
    const accessToken = (session as WfoSession | null)?.accessToken;

    return useCallback(
        async <T>(path: string, init?: RequestInit): Promise<T> => {
            const response = await fetch(
                `${orchestratorApiBaseUrl}/nms${path}`,
                {
                    ...init,
                    headers: {
                        'Content-Type': 'application/json',
                        ...(accessToken
                            ? { Authorization: `Bearer ${accessToken}` }
                            : {}),
                    },
                },
            );
            if (!response.ok) {
                throw new Error(await errorMessage(response));
            }
            return response.json() as Promise<T>;
        },
        [orchestratorApiBaseUrl, accessToken],
    );
};

/** GET helper with loading/error state and optional polling interval (ms). */
export const useNmsQuery = <T>(path: string, pollInterval?: number) => {
    const nmsFetch = useNmsFetch();
    const [data, setData] = useState<T | undefined>();
    const [error, setError] = useState<string | undefined>();
    const [isLoading, setIsLoading] = useState(true);

    const refetch = useCallback(() => {
        nmsFetch<T>(path)
            .then((result) => {
                setData(result);
                setError(undefined);
            })
            .catch((e: Error) => setError(e.message))
            .finally(() => setIsLoading(false));
    }, [nmsFetch, path]);

    useEffect(() => {
        refetch();
        if (!pollInterval) return;
        const timer = setInterval(refetch, pollInterval);
        return () => clearInterval(timer);
    }, [refetch, pollInterval]);

    return { data, error, isLoading, refetch };
};
