import InstitutionProfileForm from './InstitutionProfileForm'

const sections = [
  { title: 'Company registration', fields: [
    ['name', 'Registered corporate name'],
    ['registration', 'Registration number'],
    ['incorporated', 'Date of incorporation', 'date'],
    ['country', 'Country of incorporation'],
  ] },
  { title: 'Business operations', fields: [
    ['industry', 'Industry'],
    ['activity', 'Principal business activity'],
    ['address', 'Registered office address'],
    ['website', 'Company website', 'url'],
  ] },
  { title: 'Corporate contact', fields: [
    ['representative', 'Authorized representative'],
    ['position', 'Position'],
    ['email', 'Business email', 'email'],
    ['phone', 'Business phone', 'tel'],
  ] },
]

export default function CorporateProfilePage({ userId }: { userId: number }) {
  return <InstitutionProfileForm title="Corporate Profile" storageKey={'fms:admin:corporate-profile:' + userId} sections={sections} />
}
