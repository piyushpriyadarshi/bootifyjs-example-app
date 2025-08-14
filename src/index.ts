import 'reflect-metadata'
import { ZodError, z } from 'zod'

import dotenv from 'dotenv'
dotenv.config()

// Notice how we can import directly from our framework!
import { createBootifyApp } from 'bootifyjs'
import { HelloController } from './HelloController'
import { bootstrapSequelizeDatabase } from './db'
import { UserController } from './user/UserController'
import { HealthController } from './health/HealthController'
// import { AppConfig } from './config/config.service'
// import { registerControllers } from './elysia/router'

import { AppConfig } from 'bootifyjs/config'

async function main() {
  const appSchema = z.object({
    REDIS_HOST: z.string().default('localhost'),
    REDIS_PORT: z.number().default(6379),
    REDIS_PASSWORD: z.string().optional(),
    CONFIG_DEBUG: z.boolean().default(true),
  })

  AppConfig.initialize(appSchema as any)
  console.log('Starting new application with BootifyJS...')

  await bootstrapSequelizeDatabase()
  const appConfig = AppConfig.getInstance()

  console.log(appConfig.getAll())

  const { start, app } = await createBootifyApp({
    controllers: [HelloController, UserController, HealthController],
    port: 4000, // Use a different port
    enableSwagger: false,
  })

  app.setErrorHandler((error, request, reply) => {
    console.error('Error', error)
    if (error instanceof ZodError) {
      reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Validation failed',
        details: error.issues,
      })
    } else if ((error as any).statusCode) {
      reply.send(error)
    } else {
      // app.log.error(error)
      reply.status(500).send({ message: 'Internal Server Error' })
    }
  })
  await start()

  console.log('Application is running on http://localhost:4000')
}

main()
