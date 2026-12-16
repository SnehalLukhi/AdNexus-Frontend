import {
  canAccessPage, isAppAllowed, isSiteAllowed, filterAppsForUser, filterSitesForUser,
} from './permissions';

const admin = { role: 'admin', permissions: {} };
const partnerUser = (permissions) => ({ role: 'domain_user', partner: 'Hp Kp', permissions: { canAccessDashboard: true, ...permissions } });

const apps = [
  { id: 'APP-1001', packageName: 'com.adnexus.one', partner: 'Hp Kp' },
  { id: 'APP-1002', packageName: 'com.adnexus.two', partner: 'Hp Kp' },
  { id: 'APP-1003', packageName: 'com.adnexus.three', partner: 'Other' },
];
const sites = [
  { domain: 'a.example.com' }, { domain: 'b.example.com' }, { domain: 'other.org' },
];

describe('Apps / Sites scope', () => {
  test('admin sees everything', () => {
    expect(filterAppsForUser(admin, apps)).toHaveLength(3);
    expect(filterSitesForUser(admin, sites)).toHaveLength(3);
    expect(canAccessPage(admin, 'apps')).toBe(true);
    expect(canAccessPage(admin, 'websites')).toBe(true);
  });

  test('only explicitly assigned apps; partner name gives nothing extra', () => {
    const u = partnerUser({ allowedAppIds: ['com.adnexus.one'] });
    expect(filterAppsForUser(u, apps).map((a) => a.id)).toEqual(['APP-1001']);
    expect(isAppAllowed(u, apps[1])).toBe(false);
  });

  test('package match is case-insensitive and unassigned user sees nothing', () => {
    expect(isAppAllowed(partnerUser({ allowedAppIds: ['COM.ADNEXUS.TWO'] }), apps[1])).toBe(true);
    expect(filterAppsForUser(partnerUser({}), apps)).toHaveLength(0);
    expect(filterAppsForUser(partnerUser({ allowedAppIds: [] }), apps)).toHaveLength(0);
  });

  test('sites: exact site or whole domain (covers sub-domains)', () => {
    expect(filterSitesForUser(partnerUser({ allowedSites: ['a.example.com'] }), sites)).toHaveLength(1);
    expect(filterSitesForUser(partnerUser({ allowedDomains: ['example.com'] }), sites).map((s) => s.domain))
      .toEqual(['a.example.com', 'b.example.com']);
    expect(isSiteAllowed(partnerUser({ allowedDomains: ['example.com'] }), 'notexample.com')).toBe(false);
  });

  test('page access needs Dashboard flag plus an assignment', () => {
    expect(canAccessPage(partnerUser({ allowedAppIds: ['com.adnexus.one'] }), 'apps')).toBe(true);
    expect(canAccessPage(partnerUser({}), 'apps')).toBe(false);
    expect(canAccessPage(partnerUser({ allowedSites: ['a.example.com'] }), 'websites')).toBe(true);
    expect(canAccessPage(partnerUser({ allowedAppIds: ['com.adnexus.one'], canAccessDashboard: false }), 'apps')).toBe(false);
  });
});
