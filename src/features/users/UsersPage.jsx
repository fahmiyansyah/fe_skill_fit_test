import { useState } from 'react'
import { ResourceWorkspace } from '../../components/shared/ResourceWorkspace'
import { SectionCard } from '../../components/ui/SectionCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { normalizeUser } from '../../lib/api/communityTransforms'
import { usePaginatedCollection } from '../../lib/api/usePaginatedCollection'

const userFields = [
  { name: 'id', type: 'hidden' },
  { name: 'name', label: 'Nama user', placeholder: 'Admin RT' },
  { name: 'email', label: 'Email', type: 'email', placeholder: 'admin@rt.local' },
  {
    name: 'role',
    label: 'Role',
    type: 'select',
    options: [
      { value: 'admin', label: 'Admin' },
      { value: 'treasurer', label: 'Bendahara' },
    ],
  },
  {
    name: 'password',
    label: 'Password',
    type: 'password',
    placeholder: 'Isi password',
    fullWidth: true,
    hint: 'Wajib saat create. Saat edit boleh dikosongkan jika tidak ingin ganti password.',
  },
]

export function UsersPage({ dataVersion, saveUser }) {
  const [selectedUserId, setSelectedUserId] = useState(null)
  const usersTable = usePaginatedCollection({
    endpoint: '/users',
    initialSortBy: 'name',
    initialSortDirection: 'asc',
    mapItem: normalizeUser,
    refreshKey: dataVersion,
  })

  return (
    <ResourceWorkspace
      title="Master User"
      description="Kelola akun admin dan bendahara yang dapat mengakses aplikasi."
      items={usersTable.rows}
      isTableLoading={usersTable.isLoading}
      fields={userFields}
      columns={[
        { key: 'name', label: 'Nama', sortKey: 'name' },
        { key: 'email', label: 'Email', sortKey: 'email' },
        {
          key: 'role',
          label: 'Role',
          sortKey: 'role',
          render: (row) => (
            <StatusBadge status={row.role}>
              {row.role === 'admin' ? 'Admin' : 'Bendahara'}
            </StatusBadge>
          ),
        },
      ]}
      onSearchChange={usersTable.setSearch}
      selectedId={selectedUserId}
      setSelectedId={setSelectedUserId}
      onSort={usersTable.handleSort}
      pagination={{
        currentPage: usersTable.meta.currentPage,
        lastPage: usersTable.meta.lastPage,
        perPage: usersTable.meta.perPage,
        total: usersTable.meta.total,
        onPageChange: usersTable.setPage,
        onPerPageChange: usersTable.setPerPage,
      }}
      searchValue={usersTable.search}
      sortBy={usersTable.sortBy}
      sortDirection={usersTable.sortDirection}
      tableRows={usersTable.rows}
      createEmptyValue={() => ({
        name: '',
        email: '',
        role: 'treasurer',
        password: '',
      })}
      onSave={saveUser}
      renderView={({ item }) => {
        if (!item) {
          return null
        }

        return (
          <SectionCard title="Detail user" description="Data akun dari backend Laravel.">
            <div className="detail-grid">
              <DetailItem label="Nama" value={item.name} />
              <DetailItem label="Email" value={item.email} />
              <DetailItem label="Role" value={item.role === 'admin' ? 'Admin' : 'Bendahara'} />
            </div>
          </SectionCard>
        )
      }}
    />
  )
}

function DetailItem({ label, value }) {
  return (
    <div className="detail-item">
      <span className="detail-item__label">{label}</span>
      <strong className="detail-item__value">{value}</strong>
    </div>
  )
}
