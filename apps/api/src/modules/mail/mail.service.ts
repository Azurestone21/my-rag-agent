import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private readonly config: ConfigService) {
    // 创建发件通道
    this.transporter = nodemailer.createTransport({
      host: this.config.get<string>('MAIL_HOST'),
      port: this.config.get<number>('MAIL_PORT'),
      secure: this.config.get<string>('MAIL_SECURE') === 'true', // 465端口为true
      auth: {
        user: this.config.get<string>('MAIL_USER'),
        pass: this.config.get<string>('MAIL_PASS'),
      },
    });

    // 启动时验证配置（可选，方便排查）
    this.transporter.verify((error) => {
      if (error) {
        this.logger.error('邮件服务配置错误:', error);
      } else {
        this.logger.log('邮件服务已就绪');
      }
    });
  }

  /**
   * 发送邮件
   * @param to 收件人邮箱
   * @param subject 邮件主题
   * @param html 邮件HTML内容
   */
  async sendMail(to: string, subject: string, html: string) {
    try {
      await this.transporter.sendMail({
        from: this.config.get<string>('MAIL_FROM'),
        to,
        subject,
        html,
      });
      this.logger.log(`邮件已发送至 ${to}`);
    } catch (error) {
      this.logger.error(`发送邮件至 ${to} 失败:`, error);
      throw error;
    }
  }
}