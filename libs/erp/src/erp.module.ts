import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { FakeErpInvoiceClient } from './fake-erp-invoice-client.js';
import { ERP_INVOICE_CLIENT } from './erp-invoice-client.interface.js';

@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: ERP_INVOICE_CLIENT,
      useFactory: (config: ConfigService) => {
        const useFake = config.get<string>('ERP_USE_FAKE_CLIENT') !== 'false';
        return useFake ? new FakeErpInvoiceClient() : new FakeErpInvoiceClient();
      },
      inject: [ConfigService],
    },
  ],
  exports: [ERP_INVOICE_CLIENT],
})
export class ErpModule {}
