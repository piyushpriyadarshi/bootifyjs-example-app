import { requestContextStore } from 'bootifyjs'
import pino from 'pino'

export const loggerFactory = (): pino.Logger => {
  //   const configService = container.resolve<LoggingConfigService>(LoggingConfigService)
  //   const { config } = configService

  const pinoOptions: pino.LoggerOptions = {
    // level: 'info',
    messageKey: 'message',
    base: {
      service: process.env.SERVICE_NAME || 'BOOTIFYJS',
      pid: process.pid,
    },
    mixin() {
      const store = requestContextStore.getStore()
      if (!store) {
        return {}
      }
      return Object.fromEntries(store.entries())
    },
    timestamp: () => `,"timestamp":"${new Date().toISOString()}"`,
  }

  const transportTargets: pino.TransportTargetOptions[] = []

  // Add console transport for development
  //   if (config.LOG_LEVEL === 'debug' || config.LOG_LEVEL === 'trace') {
  //     // transportTargets.push({
  //     //   target: 'pino-pretty',
  //     //   level: 'debug',
  //     //   options: { colorize: true, translateTime: 'SYS:standard', ignore: 'pid,hostname,service' },
  //     // })
  //   } else {
  //     // Structured JSON logs for production
  //     transportTargets.push({
  //       target: 'pino/file', // pino/file writes to stdout by default
  //       level: 'info',
  //       options: {},
  //     })
  //   }

  // Add ClickHouse transport if enabled
  if (process.env.CLICKHOUSE_ENABLED) {
    transportTargets.push({
      target: './clickhouse.transport.js', // Path relative to the running script
      level: 'info',
      options: {
        url: process.env.CLICKHOUSE_URL,
        username: process.env.CLICKHOUSE_USER,
        password: process.env.CLICKHOUSE_PASSWORD,
        database: process.env.CLICKHOUSE_DB,
        application: process.env.SERVICE_NAME,
      },
    })
  }

  return pino({ ...pinoOptions })
}

const logger = loggerFactory()

export default logger
