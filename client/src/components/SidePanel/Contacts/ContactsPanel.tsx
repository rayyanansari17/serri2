import { useState } from 'react';
import { useGetContacts, useCreateContact, useImportContacts } from '~/data-provider';
import { Button, Input, Label, Spinner } from '@librechat/client';
import { type TContact } from 'librechat-data-provider';
import { useLocalize } from '~/hooks';

export default function ContactsPanel() {
  const localize = useLocalize();
  const [page, setPage] = useState(1);
  const { data, isLoading, refetch } = useGetContacts(page, 20);
  const createMutation = useCreateContact();
  const importMutation = useImportContacts();

  const [activeTab, setActiveTab] = useState<'list' | 'add'>('list');
  const [isImporting, setIsImporting] = useState(false);
  const [formData, setFormData] = useState({ name: '', company: '', role: '', email: '', notes: '' });

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    const formData = new FormData();
    formData.append('file', file);

    importMutation.mutate(formData, {
      onSuccess: () => {
        setIsImporting(false);
        refetch();
      },
      onError: () => {
        setIsImporting(false);
      }
    });
    e.target.value = '';
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData, {
      onSuccess: () => {
        setFormData({ name: '', company: '', role: '', email: '', notes: '' });
        setActiveTab('list');
        refetch();
      }
    });
  };

  return (
    <div className="flex flex-col h-full bg-background text-text-primary">
      <div className="flex border-b border-border-light dark:border-border-heavy">
        <button
          className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'list' ? 'border-b-2 border-blue-500 text-blue-600' : 'text-text-secondary hover:text-text-primary'}`}
          onClick={() => setActiveTab('list')}
        >
          {localize('com_ui_contacts')}
        </button>
        <button
          className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'add' ? 'border-b-2 border-blue-500 text-blue-600' : 'text-text-secondary hover:text-text-primary'}`}
          onClick={() => setActiveTab('add')}
        >
          {localize('com_ui_add')}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        {activeTab === 'list' ? (
          <div className="space-y-4">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {localize('com_ui_directory')} {data?.total ? `(${data.total})` : ''}
              </h3>
              <div className="flex gap-2">
                <Label
                  htmlFor="csv-upload-panel"
                  className="cursor-pointer text-xs bg-green-600 hover:bg-green-700 text-white px-2 py-1 rounded transition-colors flex items-center"
                >
                  {isImporting || importMutation.isLoading ? <Spinner className="w-3 h-3 mr-1" /> : null}
                  Import CSV
                </Label>
                <input
                  id="csv-upload-panel"
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={handleImport}
                  disabled={isImporting || importMutation.isLoading}
                />
              </div>
            </div>

            {isLoading ? (
              <div className="flex justify-center py-10">
                <Spinner className="w-6 h-6" />
              </div>
            ) : (
              <div className="space-y-3">
                {data?.contacts?.map((c: TContact) => (
                  <div key={c._id} className="p-3 border border-border-light dark:border-border-heavy rounded-lg bg-panel-100 dark:bg-gray-800/50 hover:bg-panel-200 transition-colors">
                    <div className="flex justify-between items-start mb-1">
                      <h4 className="font-semibold text-sm">{c.name}</h4>
                      <span className="text-[10px] bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-text-secondary">
                        {c.role || 'No role'}
                      </span>
                    </div>
                    {(c.company || c.email) && (
                      <div className="text-[11px] text-text-secondary truncate">
                        {c.company}{c.company && c.email ? ' | ' : ''}{c.email}
                      </div>
                    )}
                  </div>
                ))}
                {(!data?.contacts || data.contacts.length === 0) && (
                  <div className="text-center text-text-secondary text-sm py-10">
                    No contacts found.
                  </div>
                )}
                
                {data?.total && data.total > 20 && (
                  <div className="flex justify-between items-center pt-2 border-t border-border-light">
                    <Button disabled={page === 1} onClick={() => setPage(p => p - 1)} variant="outline" size="xs">Prev</Button>
                    <span className="text-xs">Page {page}</span>
                    <Button disabled={data.contacts.length < 20} onClick={() => setPage(p => p + 1)} variant="outline" size="xs">Next</Button>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <Label className="text-xs mb-1" htmlFor="p-name">Name</Label>
              <Input
                id="p-name"
                size="sm"
                className="h-8 text-sm"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="John Doe"
                required
              />
            </div>
            <div>
              <Label className="text-xs mb-1" htmlFor="p-email">Email</Label>
              <Input
                id="p-email"
                type="email"
                size="sm"
                className="h-8 text-sm"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="john@example.com"
              />
            </div>
            <div>
              <Label className="text-xs mb-1" htmlFor="p-company">Company</Label>
              <Input
                id="p-company"
                size="sm"
                className="h-8 text-sm"
                value={formData.company}
                onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                placeholder="Acme Corp"
              />
            </div>
            <div>
              <Label className="text-xs mb-1" htmlFor="p-role">Role</Label>
              <Input
                id="p-role"
                size="sm"
                className="h-8 text-sm"
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                placeholder="Manager"
              />
            </div>
            <div>
              <Label className="text-xs mb-1" htmlFor="p-notes">Notes</Label>
              <textarea
                id="p-notes"
                className="w-full rounded-md border border-border-light bg-transparent px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                rows={3}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Notes..."
              />
            </div>
            <Button type="submit" className="w-full h-8 text-sm" disabled={createMutation.isLoading}>
              {createMutation.isLoading ? <Spinner className="w-3 h-3 mx-auto" /> : 'Save Contact'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
