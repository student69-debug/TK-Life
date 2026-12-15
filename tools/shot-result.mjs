// Student Life's own bell button (its CSS, 36 px) is the only small button allowed on a phone: not ours to change
const ALLOWED_SMALL = /^icon-btn bell-btn:(3[6-9]|4[0-3])$/;   // its usual 36 px, not smaller
export function validShot(line, width) {
  const m = line.match(/ w=(\d+) scroll=(\d+) over=0 /);
  const small = (line.match(/ small=(.*)$/) || [])[1];
  const phoneOk = width > 640 || small === '0' || (small || '').split(',').every((x) => ALLOWED_SMALL.test(x));
  return !!m && +m[1] === width && +m[2] <= width &&
    line.includes(' errs=0 small=') && !/ WIDE|NO WINDOW| LEFT|WRONG|missing result/.test(line) && phoneOk;
}
