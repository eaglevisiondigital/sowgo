export function retarget(source, familyUrl, goUrl = familyUrl) {
  const paths = {
    '/register': familyUrl, '/register/': familyUrl,
    '/registration': familyUrl, '/registration/': familyUrl,
    '/go': goUrl, '/go/': goUrl
  };
  for (const [path, target] of Object.entries(paths)) {
    const route = new RegExp('^' + path + '[ \\t]+[^\\r\\n]*$', 'gm');
    if ([...source.matchAll(route)].length !== 1) throw new Error('Expected exactly one redirect for ' + path);
    source = source.replace(route, path + ' ' + target + ' 302!');
  }
  return source;
}
