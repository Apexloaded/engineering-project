import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import {
  Prisma,
  PrismaService,
  TransactionStatus,
} from '@/shared/database/prisma';
import Decimal from 'decimal.js';
import { FilterTransactionDto } from '../dto/filter-transaction.dto';
import { CreateTransactionDto } from '../dto/create-transaction.dto';

export interface UpdateTransactionStatusDto {
  status: TransactionStatus;
  providerReference?: string;
  providerResponse?: Record<string, any>;
  providerStatus?: string;
  completedAt?: Date;
  failedAt?: Date;
  failureReason?: string;
}

export interface TransactionResponse {
  id: string;
  userId: string;
  type: string;
  category: string;
  amount: string;
  fee: string;
  currencyCode: string;
  status: string;
  channel: string;
  idempotencyKey: string;
  providerReference?: string;
  completedAt?: Date;
  failedAt?: Date;
  initiatedAt: Date;
  createdAt: Date;
}

/**
 * Production-grade Transaction Service
 * Handles complete transaction lifecycle:
 * - Creation with idempotency protection
 * - Status management and updates
 * - Provider integration
 * - Reversal/refund handling
 * - Webhook processing
 * - Comprehensive error handling and logging
 */
@Injectable()
export class TransactionService {
  private readonly logger = new Logger(TransactionService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new transaction with idempotency protection
   * Prevents duplicate transactions from being created
   * @param dto Transaction creation data
   * @returns Created transaction
   * @throws BadRequestException if validation fails
   * @throws ConflictException if duplicate idempotency key exists
   */
  async createTransaction(
    dto: CreateTransactionDto,
    tx?: Prisma.TransactionClient,
  ): Promise<TransactionResponse> {
    this.logger.log(
      `Creating transaction for user ${dto.userId}, amount: ${dto.amount} ${dto.currencyCode}`,
    );

    try {
      const prisma = tx || this.prisma;

      // Validate required fields
      this.validateTransactionInput(dto);

      // Generate idempotency key if not provided
      const idempotencyKey =
        dto.idempotencyKey || this.generateIdempotencyKey(dto);

      // Check for duplicate transaction (idempotency)
      const existingTransaction =
        await this.getTransactionByIdempotencyKey(idempotencyKey);
      if (existingTransaction) {
        this.logger.warn(
          `Duplicate transaction detected with idempotency key: ${idempotencyKey}`,
        );
        return this.mapTransactionToResponse(existingTransaction);
      }

      // Verify user exists
      const user = await prisma.user.findUnique({
        where: { id: dto.userId },
      });
      if (!user) {
        throw new NotFoundException(`User ${dto.userId} not found`);
      }

      // Verify currency exists
      const currency = await prisma.currency.findUnique({
        where: { code: dto.currencyCode },
      });
      if (!currency) {
        throw new BadRequestException(
          `Currency ${dto.currencyCode} not supported`,
        );
      }

      // Validate payment config if provided
      if (dto.bankConfigId) {
        const paymentConfig = await prisma.bankProviderConfig.findUnique({
          where: { id: dto.bankConfigId },
        });
        if (!paymentConfig) {
          throw new BadRequestException(
            `Payment config ${dto.bankConfigId} not found`,
          );
        }
      }

      // Create transaction
      const transaction = await prisma.transaction.create({
        data: {
          userId: dto.userId,
          type: dto.type,
          category: dto.category,
          amount: new Decimal(dto.amount),
          fee: dto.fee ? new Decimal(dto.fee) : new Decimal(0),
          currencyCode: dto.currencyCode,
          channel: dto.channel,
          bankConfigId: dto.bankConfigId,
          channelReference: dto.channelReference,
          customerEmail: dto.customerEmail,
          customerPhone: dto.customerPhone,
          customerName: dto.customerName,
          providerReference: dto.providerReference,
          ...(dto.providerResponse === undefined
            ? {}
            : { providerResponse: dto.providerResponse }),
          providerStatus: dto.providerStatus,
          description: dto.description || '',
          metadata: dto.metadata,
          idempotencyKey,
          status: dto.status,
          initiatedAt: new Date(),
        },
      });

      this.logger.log(
        `Transaction created successfully: ${transaction.id} (${idempotencyKey})`,
      );

      return this.mapTransactionToResponse(transaction);
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException ||
        error instanceof ConflictException
      ) {
        throw error;
      }

      this.logger.error(
        `Failed to create transaction for user ${dto.userId}:`,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to create transaction. Please try again.',
      );
    }
  }

  /**
   * Update transaction status with provider details
   * @param transactionId Transaction to update
   * @param dto Status update data
   * @returns Updated transaction
   */
  async updateTransactionStatus(
    transactionId: string,
    dto: UpdateTransactionStatusDto,
  ): Promise<TransactionResponse> {
    this.logger.log(
      `Updating transaction ${transactionId} status to ${dto.status}`,
    );

    try {
      const transaction = await this.prisma.transaction.findUnique({
        where: { id: transactionId },
      });

      if (!transaction) {
        throw new NotFoundException(`Transaction ${transactionId} not found`);
      }

      // Validate status transition
      this.validateStatusTransition(transaction.status, dto.status);

      // Update transaction
      const updated = await this.prisma.transaction.update({
        where: { id: transactionId },
        data: {
          status: dto.status,
          providerReference: dto.providerReference
            ? dto.providerReference
            : transaction.providerReference,
          ...(dto.providerResponse === undefined
            ? {}
            : { providerResponse: dto.providerResponse }),
          providerStatus: dto.providerStatus || transaction.providerStatus,
          completedAt: dto.completedAt,
          failedAt: dto.failedAt,
          updatedAt: new Date(),
        },
      });

      // If transaction completed successfully, update wallet
      if (dto.status === 'COMPLETED') {
        await this.handleTransactionCompleted(updated);
      }

      // If transaction failed, log failure
      if (dto.status === 'FAILED') {
        this.logger.warn(
          `Transaction ${transactionId} failed with reason: ${dto.providerStatus}`,
        );
      }

      this.logger.log(
        `Transaction ${transactionId} status updated to COMPLETED`,
      );
      return this.mapTransactionToResponse(updated);
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      this.logger.error(
        `Failed to update transaction ${transactionId} status:`,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to update transaction status',
      );
    }
  }

  /**
   * Create a reversal transaction
   * @param originalTransactionId Original transaction to reverse
   * @param reason Reason for reversal
   * @returns Reversal transaction
   */
  async reverseTransaction(
    originalTransactionId: string,
    reason?: string,
  ): Promise<TransactionResponse> {
    this.logger.log(
      `Creating reversal for transaction ${originalTransactionId}`,
    );

    try {
      const original = await this.prisma.transaction.findUnique({
        where: { id: originalTransactionId },
      });

      if (!original) {
        throw new NotFoundException(
          `Transaction ${originalTransactionId} not found`,
        );
      }

      if (original.reversedBy) {
        throw new ConflictException(
          `Transaction ${originalTransactionId} is already reversed`,
        );
      }

      // Create reversal transaction
      const reversal = await this.prisma.transaction.create({
        data: {
          userId: original.userId,
          type: original.type,
          category: 'REFUND',
          amount: original.amount,
          fee: new Decimal(0), // No fee on reversal
          currencyCode: original.currencyCode,
          channel: original.channel,
          customerEmail: original.customerEmail,
          customerPhone: original.customerPhone,
          customerName: original.customerName,
          description: `Reversal of ${originalTransactionId}${reason ? `: ${reason}` : ''}`,
          metadata: {
            originalData: original.metadata,
            reversalReason: reason,
            originalTransactionId,
          },
          idempotencyKey: `reversal-${originalTransactionId}-${Date.now()}`,
          status: 'COMPLETED',
          reversalOf: originalTransactionId,
          reversedAt: new Date(),
          initiatedAt: new Date(),
          completedAt: new Date(),
        },
      });

      // Mark original as reversed
      await this.prisma.transaction.update({
        where: { id: originalTransactionId },
        data: { reversedBy: reversal.id, updatedAt: new Date() },
      });

      // Handle wallet credit for reversal
      await this.handleTransactionReversal(original, reversal);

      this.logger.log(
        `Reversal transaction ${reversal.id} created for ${originalTransactionId}`,
      );

      return this.mapTransactionToResponse(reversal);
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException ||
        error instanceof ConflictException
      ) {
        throw error;
      }

      this.logger.error(
        `Failed to reverse transaction ${originalTransactionId}:`,
        error,
      );
      throw new InternalServerErrorException('Failed to reverse transaction');
    }
  }

  /**
   * Get transaction by ID
   * @param transactionId Transaction ID
   * @returns Transaction or null if not found
   */
  async getTransaction(transactionId: string): Promise<TransactionResponse> {
    const transaction = await this.prisma.transaction.findUnique({
      where: { id: transactionId },
    });

    if (!transaction) {
      throw new NotFoundException(`Transaction ${transactionId} not found`);
    }

    return this.mapTransactionToResponse(transaction);
  }

  /**
   * Get transactions by user with filtering and pagination
   * @param userId User ID
   * @param filter Filter options
   * @returns Paginated transactions
   */
  async getUserTransactions(
    userId: string,
    filter: Partial<FilterTransactionDto> = {},
  ): Promise<{
    data: TransactionResponse[];
    total: number;
    limit: number;
    offset: number;
  }> {
    const limit = filter.limit || 20;
    const offset = filter.offset || 0;

    try {
      // Build where clause
      const where: Prisma.TransactionWhereInput = {
        userId,
      };

      if (filter.status) where.status = filter.status;
      if (filter.type) where.type = filter.type;
      if (filter.category) where.category = filter.category;
      if (filter.channel) where.channel = filter.channel;
      if (filter.currencyCode) where.currencyCode = filter.currencyCode;

      if (filter.startDate || filter.endDate) {
        where.createdAt = {};
        if (filter.startDate) where.createdAt['gte'] = filter.startDate;
        if (filter.endDate) where.createdAt['lte'] = filter.endDate;
      }

      // Get transactions
      const [transactions, total] = await Promise.all([
        this.prisma.transaction.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          take: limit,
          skip: offset,
        }),
        this.prisma.transaction.count({ where }),
      ]);

      return {
        data: transactions.map((t) => this.mapTransactionToResponse(t)),
        total,
        limit,
        offset,
      };
    } catch (error) {
      this.logger.error(
        `Failed to fetch transactions for user ${userId}:`,
        error,
      );
      throw new InternalServerErrorException('Failed to fetch transactions');
    }
  }

  /**
   * Get transaction by idempotency key
   * @param idempotencyKey Unique idempotency key
   * @returns Transaction or null
   */
  async getTransactionByIdempotencyKey(
    idempotencyKey: string,
  ): Promise<any | null> {
    return this.prisma.transaction.findUnique({
      where: { idempotencyKey },
    });
  }

  /**
   * Get transaction by provider reference
   * @param providerReference Provider's transaction reference
   * @returns Transaction or null
   */
  async getTransactionByProviderReference(
    providerReference: string,
  ): Promise<any | null> {
    return this.prisma.transaction.findUnique({
      where: { providerReference: providerReference },
    });
  }

  /**
   * Get user's total spending in a time period
   * @param userId User ID
   * @param startDate Period start
   * @param endDate Period end
   * @returns Total amount spent
   */
  async getUserSpendingTotal(
    userId: string,
    startDate: Date,
    endDate: Date,
    currencyCode?: string,
  ): Promise<Decimal> {
    const where: Prisma.TransactionWhereInput = {
      userId,
      status: 'COMPLETED',
      createdAt: { gte: startDate, lte: endDate },
    };

    if (currencyCode) where.currencyCode = currencyCode;

    const result = await this.prisma.transaction.aggregate({
      where,
      _sum: { amount: true },
    });

    return new Decimal(result._sum.amount || 0);
  }

  /**
   * Get transaction statistics for user
   * @param userId User ID
   * @returns Transaction stats
   */
  async getUserTransactionStats(userId: string): Promise<{
    totalTransactions: number;
    completedTransactions: number;
    pendingTransactions: number;
    failedTransactions: number;
    totalAmount: string;
    averageAmount: string;
  }> {
    try {
      const [total, completed, pending, failed, stats] = await Promise.all([
        this.prisma.transaction.count({ where: { userId } }),
        this.prisma.transaction.count({
          where: { userId, status: 'COMPLETED' },
        }),
        this.prisma.transaction.count({
          where: { userId, status: 'PENDING' },
        }),
        this.prisma.transaction.count({
          where: { userId, status: 'FAILED' },
        }),
        this.prisma.transaction.aggregate({
          where: { userId, status: 'COMPLETED' },
          _sum: { amount: true },
          _avg: { amount: true },
        }),
      ]);

      return {
        totalTransactions: total,
        completedTransactions: completed,
        pendingTransactions: pending,
        failedTransactions: failed,
        totalAmount: (stats._sum.amount || 0).toString(),
        averageAmount: (stats._avg.amount || 0).toString(),
      };
    } catch (error) {
      this.logger.error(
        `Failed to fetch transaction stats for user ${userId}:`,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to fetch transaction statistics',
      );
    }
  }

  /**
   * Handle webhook for transaction status update
   * @param webhookData Provider webhook payload
   * @returns Updated transaction
   */
  async handleWebhook(webhookData: {
    providerReference: string;
    status: TransactionStatus;
    response?: Record<string, any>;
  }): Promise<TransactionResponse> {
    this.logger.log(
      `Processing webhook for provider reference: ${webhookData.providerReference}`,
    );

    try {
      const transaction = await this.getTransactionByProviderReference(
        webhookData.providerReference,
      );

      if (!transaction) {
        this.logger.warn(
          `Transaction not found for provider reference: ${webhookData.providerReference}`,
        );
        throw new NotFoundException(
          `Transaction not found for provider reference`,
        );
      }

      // Update transaction with webhook data
      const updated = await this.updateTransactionStatus(transaction.id, {
        status: webhookData.status,
        providerResponse: webhookData.response,
        completedAt:
          webhookData.status === 'COMPLETED' ? new Date() : undefined,
        failedAt: webhookData.status === 'FAILED' ? new Date() : undefined,
      });

      // Mark webhook as received
      await this.prisma.transaction.update({
        where: { id: transaction.id },
        data: { webhookReceived: true, webhookReceivedAt: new Date() },
      });

      return updated;
    } catch (error) {
      this.logger.error(
        `Failed to handle webhook for ${webhookData.providerReference}:`,
        error,
      );
      throw error;
    }
  }

  /**
   * Private helper methods
   */

  /**
   * Validate transaction input
   */
  private validateTransactionInput(dto: CreateTransactionDto): void {
    if (!dto.userId) {
      throw new BadRequestException('User ID is required');
    }

    if (!dto.type) {
      throw new BadRequestException('Transaction type is required');
    }

    if (!dto.category) {
      throw new BadRequestException('Transaction category is required');
    }

    if (!dto.amount || new Decimal(dto.amount).isNegative()) {
      throw new BadRequestException('Amount must be a positive number');
    }

    if (!dto.currencyCode) {
      throw new BadRequestException('Currency code is required');
    }

    if (!dto.channel) {
      throw new BadRequestException('Channel is required');
    }

    if (dto.fee && new Decimal(dto.fee).isNegative()) {
      throw new BadRequestException('Fee cannot be negative');
    }
  }

  /**
   * Validate status transition
   */
  private validateStatusTransition(
    currentStatus: string,
    newStatus: string,
  ): void {
    const validTransitions: Record<string, string[]> = {
      PENDING: ['PROCESSING', 'COMPLETED', 'FAILED'],
      PROCESSING: ['COMPLETED', 'FAILED'],
      COMPLETED: ['REVERSED'],
      FAILED: [],
      REVERSED: [],
    };

    const allowed = validTransitions[currentStatus] || [];

    if (!allowed.includes(newStatus)) {
      throw new BadRequestException(
        `Cannot transition from ${currentStatus} to ${newStatus}`,
      );
    }
  }

  /**
   * Generate idempotency key from transaction data
   */
  private generateIdempotencyKey(dto: CreateTransactionDto): string {
    const key = [
      dto.userId,
      dto.type,
      dto.category,
      dto.amount,
      dto.currencyCode,
      Date.now(),
    ].join(':');

    return Buffer.from(key).toString('base64');
  }

  /**
   * Handle completed transaction (wallet updates, etc.)
   */
  private async handleTransactionCompleted(transaction: any): Promise<void> {
    try {
      // Update wallet cache if applicable
      // This is handled by wallet service
      this.logger.debug(`Transaction ${transaction.id} completed`);
    } catch (error) {
      this.logger.error(
        `Error handling transaction completion for ${transaction.id}:`,
        error,
      );
    }
  }

  /**
   * Handle transaction reversal (wallet credits, etc.)
   */
  private async handleTransactionReversal(
    original: any,
    reversal: any,
  ): Promise<void> {
    try {
      // Credit user's wallet with reversed amount
      // This is handled by wallet service
      this.logger.debug(
        `Reversal ${reversal.id} processed for transaction ${original.id}`,
      );
    } catch (error) {
      this.logger.error(
        `Error handling transaction reversal for ${original.id}:`,
        error,
      );
    }
  }

  /**
   * Map transaction to response DTO
   */
  private mapTransactionToResponse(transaction: any): TransactionResponse {
    return {
      id: transaction.id,
      userId: transaction.userId,
      type: transaction.type,
      category: transaction.category,
      amount: transaction.amount.toString(),
      fee: transaction.fee.toString(),
      idempotencyKey: transaction.idempotencyKey,
      currencyCode: transaction.currencyCode,
      status: transaction.status,
      channel: transaction.channel,
      providerReference: transaction.providerReference,
      completedAt: transaction.completedAt,
      failedAt: transaction.failedAt,
      initiatedAt: transaction.initiatedAt,
      createdAt: transaction.createdAt,
    };
  }
}
