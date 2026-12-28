import InstitutionProfileForm from './InstitutionProfileForm'

const sections = [
  { title: 'Bank identity', fields: [
    ['name', 'Registered bank name'],
    ['shortName', 'Short name'],
    ['type', 'Bank classification'],
    ['established', 'Date established', 'date'],
  ] },
  { title: 'Regulatory information', fields: [
    ['country', 'Country of registration'],
    ['regulator', 'Supervisory authority'],
    ['license', 'Banking license number'],
    ['bic', 'SWIFT / BIC'],
  ] },
  { title: 'Head office and contact details', fields: [
    ['address', 'Head office address'],
    ['website', 'Bank website', 'url'],
    ['email', 'Contact email', 'email'],
    ['phone', 'Telephone', 'tel'],
  ] },
]

export default function OverallBankProfilePage({ userId }: { userId: number }) {
  return <InstitutionProfileForm title="Overall Bank Profile" storageKey={'fms:admin:overall-bank-profile:' + userId} sections={sections} />
}
