import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'admin@reneoo.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'reneooAdmin2026!' })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  password: string;
}
