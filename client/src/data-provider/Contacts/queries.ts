import { useQuery, type UseQueryOptions } from '@tanstack/react-query';
import { QueryKeys, dataService, type TContact, type TContactsListResponse } from 'librechat-data-provider';

export const useGetContacts = (page = 1, limit = 50, config?: UseQueryOptions<TContactsListResponse>) => {
  return useQuery<TContactsListResponse>(
    [QueryKeys.contacts, page, limit],
    () => dataService.getContacts(page, limit),
    {
      keepPreviousData: true,
      ...config,
    }
  );
};

export const useSearchContacts = (query: string, config?: UseQueryOptions<TContact[]>) => {
  return useQuery<TContact[]>(
    [QueryKeys.contacts, 'search', query],
    () => dataService.searchContacts(query),
    {
      enabled: !!query,
      ...config,
    }
  );
};
