import { Controller, Get } from 'bootifyjs/core'

@Controller('/health')
export class HealthController {
  @Get('/')
  check() {
    return {
      status: 'UP',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
    }
  }
}
