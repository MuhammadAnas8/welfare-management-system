import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

/** For everything that adds a money record */
export class ClientIdDto {
  @ApiPropertyOptional({
    description:
      'Id for the new record. Sending the same one again returns the record that was saved, instead of saving it twice.',
  })
  @IsOptional()
  @IsUUID()
  id?: string;
}
