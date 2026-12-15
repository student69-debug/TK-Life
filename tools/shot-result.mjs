export function validShot(line, width) {
  const m = line.match(/ w=(\d+) scroll=(\d+) over=0 /);
  return !!m && +m[1] === width && +m[2] <= width &&
    line.includes(' errs=0 small=') && !line.includes(' WIDE');
}
