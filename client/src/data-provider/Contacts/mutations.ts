import { useMutation, useQueryClient, type UseMutationOptions } from '@tanstack/react-query';
import { QueryKeys, MutationKeys, dataService, type TContact, type TContactsImportResponse } from 'librechat-data-provider';

export const useCreateContact = (
  options?: UseMutationOptions<TContact, Error, Partial<TContact>>
) => {
  const queryClient = useQueryClient();
  return useMutation(
    [MutationKeys.createContact],
    (data: Partial<TContact>) => dataService.createContact(data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries([QueryKeys.contacts]);
      },
      ...options,
    }
  );
};

export const useImportContacts = (
  options?: UseMutationOptions<TContactsImportResponse, Error, FormData>
) => {
  const queryClient = useQueryClient();
  return useMutation(
    [MutationKeys.importContacts],
    (data: FormData) => dataService.importContactsCSV(data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries([QueryKeys.contacts]);
      },
      ...options,
    }
  );
};
