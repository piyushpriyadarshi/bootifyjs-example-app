// import { logger } from 'bootifyjs'
// import { Loggable } from 'bootifyjs'
import { Loggable, Logger } from 'bootifyjs/logging'
// import { Logger } from 'bootifyjs'
import { Autowired, Controller, Get } from 'bootifyjs/core'
// import { logger, Logger } from 'bootifyjs/logging'
@Controller('/greeting')
export class HelloController {
  // private logger!: Logger

  @Autowired(Logger)
  private logger!: Logger

  @Get('/')
  sayHello() {
    // this.logger.info('Hello from controller')
    // logger.info('Hello from controller')

    this.logger.info('Hello from controller v2')
    return { message: 'Hello from my new BootifyJS App!' }
  }
}
