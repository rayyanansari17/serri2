import { useState } from 'react';
import { useGetContacts, useCreateContact, useImportContacts } from '~/data-provider';
import { Button, Input, Label, Spinner } from '@librechat/client';
import { type TContact } from 'librechat-data-provider';

export default function ContactWorkspace() {
  const [page, setPage] = useState(1);
  const { data, isLoading, refetch } = useGetContacts(page, 50);
  const createMutation = useCreateContact();
  const importMutation = useImportContacts();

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
        alert('Contacts imported successfully!');
      },
      onError: (err) => {
        setIsImporting(false);
        alert(`Failed to import: ${err.message}`);
      }
    });
    // reset input
    e.target.value = '';
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData, {
      onSuccess: () => {
        setFormData({ name: '', company: '', role: '', email: '', notes: '' });
        refetch();
      }
    });
  };

  return (
    <div className="flex flex-col h-full w-full max-w-6xl mx-auto p-4 md:p-8 overflow-y-auto text-text-primary">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Contact Workspace</h1>
        <div className="flex gap-2">
          <Label
            htmlFor="csv-upload"
            className="cursor-pointer bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md font-medium text-sm transition-colors flex items-center justify-center"
          >
            {isImporting || importMutation.isLoading ? <Spinner className="w-4 h-4 mr-2" /> : null}
            Import CSV
          </Label>
          <input
            id="csv-upload"
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleImport}
            disabled={isImporting || importMutation.isLoading}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Col: Create Form */}
        <div className="bg-panel-100 dark:bg-gray-800 p-6 rounded-xl border border-border-light dark:border-border-heavy shadow-sm">
          <h2 className="text-lg font-semibold mb-4">Add Contact</h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="John Doe"
              />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="john@example.com"
              />
            </div>
            <div>
              <Label htmlFor="company">Company</Label>
              <Input
                id="company"
                value={formData.company}
                onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                placeholder="Acme Corp"
              />
            </div>
            <div>
              <Label htmlFor="role">Role</Label>
              <Input
                id="role"
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                placeholder="Software Engineer"
              />
            </div>
            <div>
              <Label htmlFor="notes">Notes</Label>
              <Input
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Met at conference..."
              />
            </div>
            <Button type="submit" className="w-full" disabled={createMutation.isLoading}>
              {createMutation.isLoading ? <Spinner className="w-4 h-4 mx-auto" /> : 'Save Contact'}
            </Button>
          </form>
        </div>

        {/* Right Col: List */}
        <div className="lg:col-span-2 bg-panel-100 dark:bg-gray-800 p-6 rounded-xl border border-border-light dark:border-border-heavy shadow-sm flex flex-col h-[600px]">
          <h2 className="text-lg font-semibold mb-4">
            Directory {data?.total ? `(${data.total})` : ''}
          </h2>
          {isLoading ? (
            <div className="flex-1 flex justify-center items-center">
              <Spinner className="w-8 h-8" />
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto pr-2 space-y-3">
              {data?.contacts?.map((c: TContact) => (
                <div key={c._id} className="p-4 border border-border-light dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold text-md text-text-primary">{c.name || 'Unnamed'}</h3>
                    <span className="text-xs text-text-secondary bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-full">
                      {c.role || 'No role'}
                    </span>
                  </div>
                  <div className="text-sm text-text-secondary grid grid-cols-2 gap-2 mb-2">
                    {c.company && <div><span className="font-medium">Company:</span> {c.company}</div>}
                    {c.email && <div><span className="font-medium">Email:</span> {c.email}</div>}
                  </div>
                  {c.notes && <div className="text-sm italic text-gray-500 mt-2">"{c.notes}"</div>}
                  
                  {/* Render Arbitrary Attributes */}
                  {c.attributes && Object.keys(c.attributes).length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                      <h4 className="text-xs font-semibold text-gray-400 mb-1 uppercase tracking-wider">Other Attributes</h4>
                      <div className="flex flex-wrap gap-1">
                        {Object.entries(c.attributes).map(([k, v]) => (
                          <span key={k} className="text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 px-2 py-0.5 rounded border border-blue-100 dark:border-blue-800">
                            <strong>{k}:</strong> {String(v)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {(!data?.contacts || data.contacts.length === 0) && (
                <div className="text-center text-text-secondary mt-10">No contacts found. Import a CSV or create one.</div>
              )}
            </div>
          )}
          
          {data?.total && data.total > 50 && (
            <div className="mt-4 pt-4 border-t border-border-light flex justify-between items-center">
              <Button disabled={page === 1} onClick={() => setPage(p => p - 1)} variant="outline" size="sm">Previous</Button>
              <span className="text-sm">Page {page}</span>
              <Button disabled={data.contacts.length < 50} onClick={() => setPage(p => p + 1)} variant="outline" size="sm">Next</Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
