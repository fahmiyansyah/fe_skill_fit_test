import { useState } from 'react'
import { ResourceWorkspace } from '../../components/shared/ResourceWorkspace'
import { SectionCard } from '../../components/ui/SectionCard'
import { StatusBadge } from '../../components/ui/StatusBadge'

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

export function UsersPage({ db, saveUser }) {
  const [selectedUserId, setSelectedUserId] = useState(db.users[0]?.id ?? null)

  return (
    <ResourceWorkspace
      title="Master User"
      description="Kelola akun admin dan bendahara yang dapat mengakses aplikasi."
      items={db.users}
      fields={userFields}
      columns={[
        { key: 'name', label: 'Nama' },
        { key: 'email', label: 'Email' },
        {
          key: 'role',
          label: 'Role',
          render: (row) => (
            <StatusBadge status={row.role}>
              {row.role === 'admin' ? 'Admin' : 'Bendahara'}
            </StatusBadge>
          ),
        },
      ]}
      selectedId={selectedUserId}
      setSelectedId={setSelectedUserId}
      searchKeys={['name', 'email', 'role']}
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
