using System.Threading.Channels;

namespace Testimonials.Api.Email;

/// <summary>
/// Sends emails after the request is answered. Otherwise a slow answer, or an error from the mail server,
/// would reveal that an address has an account. Emails still waiting when the server stops are lost.
/// </summary>
public class BackgroundEmailSender(SmtpEmailSender smtp, ILogger<BackgroundEmailSender> logger) : BackgroundService, IEmailSender
{
    private readonly Channel<EmailMessage> _queue = Channel.CreateBounded<EmailMessage>(1000);

    public Task SendAsync(EmailMessage message, CancellationToken ct = default) => _queue.Writer.WriteAsync(message, ct).AsTask();

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var message in _queue.Reader.ReadAllAsync(stoppingToken))
        {
            try { await smtp.SendAsync(message, stoppingToken); }
            catch (Exception error) when (error is not OperationCanceledException)
            {
                logger.LogError(error, "Couldn't send the email \"{Subject}\".", message.Subject);
            }
        }
    }
}
