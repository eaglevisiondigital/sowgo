export function retarget(source, target) {
  const paths = ['/register', '/register/', '/registration', '/registration/', '/go', '/go/'];
  for (const path of paths) {
    const route = new RegExp('^' + path + '[ \\t]+[^\\r\\n]*$', 'gm');
    if ([...source.matchAll(route)].length !== 1) throw new Error('Expected exactly one redirect for ' + path);
    source = source.replace(route, path + ' ' + target + ' 302!');
  }
  return source;
}
