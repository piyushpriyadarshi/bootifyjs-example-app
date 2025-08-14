// import {
//   Model,
//   FindOptions,
//   CreateOptions,
//   UpdateOptions,
//   DestroyOptions,
//   ModelCtor,
//   Attributes,
//   CreationAttributes,
//   ProjectionAlias,
// } from 'sequelize'
// import { ICacheClient } from '../decorators/cache/ICacheClient'
// import container from '../container/container'

// /**
//  * Options to configure the AppRepository instance.
//  */
// export interface AppRepositoryOptions<T extends Model> {
//   /**
//    * Cache Time-To-Live in seconds.
//    * @default 3600
//    */
//   cacheTTL?: number
//   /**
//    * Default fields to return for find queries when no specific attributes are requested.
//    * Prevents accidental exposure of sensitive data and reduces payload size.
//    * Example: ['id', 'name', 'email']
//    */
//   defaultFields?: (keyof Attributes<T>)[]
// }

// /**
//  * An abstract, opinionated repository class providing a generic interface for data access
//  * with integrated caching and default field selection. It is designed to be extended
//  * by model-specific repositories.
//  *
//  * @template T The Sequelize model type.
//  */
// export abstract class AppRepository<T extends Model> {
//   protected readonly cacheClient: ICacheClient
//   protected readonly cacheTTL: number
//   protected readonly model: ModelCtor<T>
//   protected readonly defaultFields?: (keyof Attributes<T>)[]

//   constructor(model: ModelCtor<T>, options: AppRepositoryOptions<T> = {}) {
//     this.model = model
//     this.cacheClient = container.get<ICacheClient>('CacheClient')
//     this.cacheTTL = options.cacheTTL ?? 3600
//     this.defaultFields = options.defaultFields
//   }

//   protected getRecordCacheKey(identifier: string | number, options?: FindOptions): string {
//     let attributesSuffix = 'all' // Default if no specific attributes are requested

//     if (options?.attributes && Array.isArray(options.attributes)) {
//       // Sort attributes to ensure key is always the same regardless of order
//       // Example: ['id', 'jobRole'] -> 'id,jobRole'
//       // Example: ['jobRole', 'id'] -> 'id,jobRole'
//       attributesSuffix = [...options.attributes].sort().join(',')
//     }

//     // Creates a clean, predictable, and debuggable key
//     // Example: interview:pk:some-uuid:attrs=id,jobRole
//     return `${this.model.name.toLowerCase()}:pk:${identifier}:attrs=${attributesSuffix}`
//   }

//   protected getQueryCacheKey(options?: FindOptions): string {
//     const optionsKey = JSON.stringify(options || {})
//     return `${this.model.name.toLowerCase()}:query:${optionsKey}`
//   }

//   protected getCountCacheKey(options?: FindOptions): string {
//     const whereKey = JSON.stringify(options?.where || {})
//     return `${this.model.name.toLowerCase()}:count:${whereKey}`
//   }

//   protected getPaginationCacheKey(page: number, limit: number, options?: FindOptions): string {
//     const optionsKey = JSON.stringify(options || {})
//     return `${this.model.name.toLowerCase()}:paginate:p${page}:l${limit}:${optionsKey}`
//   }

//   // endregion

//   // region Cache Invalidation

//   protected async invalidateModelCache(): Promise<void> {
//     const pattern = `${this.model.name.toLowerCase()}:*`
//     // Note: This is a simplified implementation
//     // In a real Redis implementation, you would use SCAN with pattern matching
//     try {
//       // For now, we'll just clear specific cache patterns
//       // This would need to be implemented based on your Redis client capabilities
//       console.log(`Invalidating cache for pattern: ${pattern}`)
//     } catch (error) {
//       console.error('Cache invalidation error:', error)
//     }
//   }

//   // endregion

//   /**
//    * Injects the default attributes into the find options if no attributes
//    * are explicitly provided by the caller.
//    * @param options The original find options.
//    * @returns A new options object with default attributes injected if applicable.
//    */
//   private _injectDefaultAttributes(options?: FindOptions): FindOptions {
//     const newOptions = { ...(options || {}) }
//     if (!newOptions.attributes && this.defaultFields?.length) {
//       newOptions.attributes = this.defaultFields as (string | ProjectionAlias)[]
//     }
//     return newOptions
//   }

//   // region Core Repository Methods

//   public async create(data: CreationAttributes<T>, options?: CreateOptions): Promise<T> {
//     const newRecord = await this.model.create(data, options)
//     await this.invalidateModelCache()
//     return newRecord
//   }

//   public async findByPk(id: string | number, options?: FindOptions): Promise<T | null> {
//     const finalOptions = this._injectDefaultAttributes(options)
//     const cacheKey = this.getRecordCacheKey(id, finalOptions)

//     try {
//       const cachedData = await this.cacheClient.get(cacheKey)
//       if (cachedData) return JSON.parse(cachedData) as T
//     } catch (error) {
//       console.error('Cache read error:', error)
//     }

//     const record = await this.model.findByPk(id, finalOptions)
//     if (record) {
//       try {
//         await this.cacheClient.set(cacheKey, JSON.stringify(record), this.cacheTTL)
//       } catch (error) {
//         console.error('Cache write error:', error)
//       }
//     }
//     return record
//   }

//   public async findOne(options: FindOptions): Promise<T | null> {
//     const finalOptions = this._injectDefaultAttributes(options)
//     // findOne is not cached by default to avoid complexity with varied queries.
//     // For caching specific findOne queries, create a custom method in the child repository.
//     return this.model.findOne(finalOptions)
//   }

//   public async findAll(options?: FindOptions): Promise<T[]> {
//     const finalOptions = this._injectDefaultAttributes(options)
//     const cacheKey = this.getQueryCacheKey(finalOptions)

//     try {
//       const cachedData = await this.cacheClient.get(cacheKey)
//       if (cachedData) return JSON.parse(cachedData) as T[]
//     } catch (error) {
//       console.error('Cache read error:', error)
//     }

//     const records = await this.model.findAll(finalOptions)
//     try {
//       await this.cacheClient.set(cacheKey, JSON.stringify(records), this.cacheTTL)
//     } catch (error) {
//       console.error('Cache write error:', error)
//     }
//     return records
//   }

//   public async update(data: Partial<Attributes<T>>, options: UpdateOptions): Promise<[number]> {
//     const [affectedCount] = await this.model.update(data, options)
//     if (affectedCount > 0) await this.invalidateModelCache()
//     return [affectedCount]
//   }

//   public async delete(options: DestroyOptions): Promise<number> {
//     const affectedRows = await this.model.destroy(options)
//     if (affectedRows > 0) await this.invalidateModelCache()
//     return affectedRows
//   }

//   public async count(options?: FindOptions): Promise<number> {
//     const cacheKey = this.getCountCacheKey(options)

//     try {
//       const cachedData = await this.cacheClient.get(cacheKey)
//       if (cachedData) return parseInt(cachedData, 10)
//     } catch (error) {
//       console.error('Cache read error:', error)
//     }

//     const count = await this.model.count(options)
//     try {
//       await this.cacheClient.set(cacheKey, count.toString(), this.cacheTTL)
//     } catch (error) {
//       console.error('Cache write error:', error)
//     }
//     return count
//   }

//   public async paginate(
//     page: number = 1,
//     limit: number = 10,
//     options: FindOptions = {}
//   ): Promise<{ data: T[]; total: number; totalPages: number; currentPage: number }> {
//     const findOptions = this._injectDefaultAttributes(options)
//     const cacheKey = this.getPaginationCacheKey(page, limit, findOptions)

//     try {
//       const cachedData = await this.cacheClient.get(cacheKey)
//       if (cachedData) return JSON.parse(cachedData)
//     } catch (error) {
//       console.error('Cache read error:', error)
//     }

//     const offset = (page - 1) * limit

//     const [data, total] = await Promise.all([
//       this.findAll({ ...findOptions, offset, limit }),
//       this.count({ where: findOptions.where, include: findOptions.include }),
//     ])

//     const totalPages = Math.ceil(total / limit)
//     const response = { data, total, totalPages, currentPage: page }

//     try {
//       await this.cacheClient.set(cacheKey, JSON.stringify(response), this.cacheTTL)
//     } catch (error) {
//       console.error('Cache write error:', error)
//     }
//     return response
//   }

//   // endregion

//   // region Utility Methods

//   public async findOrCreate(
//     options: FindOptions & { defaults?: CreationAttributes<T> }
//   ): Promise<[T, boolean]> {
//     const finalOptions = this._injectDefaultAttributes(options)
//     const [record, created] = await this.model.findOrCreate(finalOptions)
//     if (created) await this.invalidateModelCache()
//     return [record, created]
//   }

//   public async upsert(
//     data: CreationAttributes<T>,
//     options?: CreateOptions
//   ): Promise<[T, boolean | null]> {
//     const [record, created] = await this.model.upsert(data, options)
//     await this.invalidateModelCache()
//     return [record, created]
//   }

//   public async bulkCreate(
//     data: ReadonlyArray<CreationAttributes<T>>,
//     options?: CreateOptions
//   ): Promise<T[]> {
//     const records = await this.model.bulkCreate(data, options)
//     if (records.length > 0) await this.invalidateModelCache()
//     return records
//   }

//   public async exists(options?: FindOptions): Promise<boolean> {
//     const count = await this.count(options)
//     return count > 0
//   }

//   public async aggregate(
//     aggregateFunction: string,
//     field: keyof Attributes<T>,
//     options?: FindOptions
//   ): Promise<number> {
//     const cacheKey = `${this.model.name.toLowerCase()}:agg:${aggregateFunction}:${String(
//       field
//     )}:${JSON.stringify(options?.where || {})}`

//     try {
//       const cachedData = await this.cacheClient.get(cacheKey)
//       if (cachedData) return parseFloat(cachedData)
//     } catch (error) {
//       console.error('Cache read error:', error)
//     }

//     const result = await this.model.aggregate(field as string, aggregateFunction, {
//       ...options,
//       plain: true,
//     })

//     const numericResult = Number(result) || 0
//     try {
//       await this.cacheClient.set(cacheKey, numericResult.toString(), this.cacheTTL)
//     } catch (error) {
//       console.error('Cache write error:', error)
//     }
//     return numericResult
//   }

//   public async findAndPluck<K extends keyof Attributes<T>>(
//     attribute: K,
//     options?: FindOptions
//   ): Promise<Array<Attributes<T>[K]>> {
//     const records = await this.findAll(options)
//     return records.map((record) => record.get(attribute))
//   }

//   // endregion
// }

import {
  Model,
  FindOptions,
  CreateOptions,
  UpdateOptions,
  DestroyOptions,
  ModelCtor,
  Attributes,
  CreationAttributes,
  ProjectionAlias,
} from 'sequelize'
import { ICacheClient } from '../client/ICacheClient'

/**
 * Options to configure the AppRepository instance.
 */
export interface AppRepositoryOptions<T extends Model> {
  /**
   * An instance of a cache client that conforms to the ICacheClient interface.
   * If not provided, caching will be disabled for this repository instance.
   */
  cacheClient?: ICacheClient
  /**
   * A flag to enable or disable caching for this repository.
   * @default true
   */
  enableCaching?: boolean
  /**
   * Cache Time-To-Live in seconds.
   * Only used if caching is enabled and a cacheClient is provided.
   * @default 3600
   */
  cacheTTL?: number
  /**
   * Default fields to return for find queries when no specific attributes are requested.
   */
  defaultFields?: (keyof Attributes<T>)[]
}

/**
 * An abstract, highly configurable repository class providing a generic interface
 * for data access with optional caching and default field selection.
 *
 * @template T The Sequelize model type.
 */
export abstract class AppRepository<T extends Model> {
  protected readonly model: ModelCtor<T>
  protected readonly cacheClient?: ICacheClient
  protected readonly enableCaching: boolean
  protected readonly cacheTTL: number
  protected readonly defaultFields?: (keyof Attributes<T>)[]

  constructor(model: ModelCtor<T>, options: AppRepositoryOptions<T> = {}) {
    this.model = model
    // Caching is now fully configurable via options
    this.enableCaching = options.enableCaching ?? true
    this.cacheClient = options.cacheClient
    this.cacheTTL = options.cacheTTL ?? 3600
    this.defaultFields = options.defaultFields
  }

  // region Cache Key Generation (No changes needed here)
  protected getRecordCacheKey(identifier: string | number, options?: FindOptions): string {
    let attributesSuffix = 'all'
    if (options?.attributes && Array.isArray(options.attributes)) {
      attributesSuffix = [...options.attributes].sort().join(',')
    }
    return `${this.model.name.toLowerCase()}:pk:${identifier}:attrs=${attributesSuffix}`
  }
  // ... other key generation methods
  // endregion

  // region Cache Invalidation
  protected async invalidateModelCache(): Promise<void> {
    // Only attempt to invalidate if caching is enabled and a client exists
    if (!this.enableCaching || !this.cacheClient) {
      return
    }
    const pattern = `${this.model.name.toLowerCase()}:*`
    try {
      // A real implementation would use the client to delete keys by pattern
      // Example: await this.cacheClient.delByPattern(pattern);
      // This requires your ICacheClient to have such a method, often using SCAN in Redis.
      console.log(`Invalidating cache for pattern: ${pattern}`)
    } catch (error) {
      console.error('Cache invalidation error:', error)
    }
  }
  // endregion

  private _injectDefaultAttributes(options?: FindOptions): FindOptions {
    const newOptions = { ...(options || {}) }
    if (!newOptions.attributes && this.defaultFields?.length) {
      newOptions.attributes = this.defaultFields as (string | ProjectionAlias)[]
    }
    return newOptions
  }

  // region Core Repository Methods
  public async create(data: CreationAttributes<T>, options?: CreateOptions): Promise<T> {
    const newRecord = await this.model.create(data, options)
    await this.invalidateModelCache()
    return newRecord
  }

  public async findByPk(id: string | number, options?: FindOptions): Promise<T | null> {
    const finalOptions = this._injectDefaultAttributes(options)

    // Check if caching is enabled and a client is available
    if (this.enableCaching && this.cacheClient) {
      const cacheKey = this.getRecordCacheKey(id, finalOptions)
      try {
        const cachedData = await this.cacheClient.get(cacheKey)
        if (cachedData) return JSON.parse(cachedData) as T
      } catch (error) {
        console.error('Cache read error:', error)
      }
    }

    const record = await this.model.findByPk(id, finalOptions)

    if (record && this.enableCaching && this.cacheClient) {
      const cacheKey = this.getRecordCacheKey(id, finalOptions)
      try {
        await this.cacheClient.set(cacheKey, JSON.stringify(record), this.cacheTTL)
      } catch (error) {
        console.error('Cache write error:', error)
      }
    }
    return record
  }

  // ... all other methods (findAll, update, etc.) would be wrapped with
  // `if (this.enableCaching && this.cacheClient)` checks similarly.
  public async findAll(options?: FindOptions): Promise<T[]> {
    const finalOptions = this._injectDefaultAttributes(options)
    if (this.enableCaching && this.cacheClient) {
      //   const cacheKey = this.getQueryCacheKey(finalOptions)
      //   const cachedData = await this.cacheClient.get(cacheKey).catch(() => null)
      //   if (cachedData) return JSON.parse(cachedData) as T[]
    }

    const records = await this.model.findAll(finalOptions)

    if (this.enableCaching && this.cacheClient) {
      //   const cacheKey = this.getQueryCacheKey(finalOptions)
      //   await this.cacheClient.set(cacheKey, JSON.stringify(records), this.cacheTTL).catch(() => null)
    }
    return records
  }
  // endregion
}
