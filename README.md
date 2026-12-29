# pi-shell-timeout

Pi's `bash` and `powershell` tools have no default time limit, so a command that hangs blocks the session until you cancel it. This gives every call without its own `timeout` a limit of 10 minutes, and tells the model what to do when it is reached.

```bash
pi install git:github.com/Nobody-302/pi-shell-timeout
```

- A timeout the model sets itself is left alone.
- With [pi-background](https://www.npmjs.com/package/pi-background) installed, `bash` is left alone too, because that package already moves long bash commands to the background.
- Change the limit with `PI_BASH_DEFAULT_TIMEOUT_S`, in seconds.

Tested with Pi 1.12.

## Development

`npm install`, then `npm test` and `npm run typecheck`.

## License

MIT
