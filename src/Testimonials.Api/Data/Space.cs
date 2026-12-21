namespace Testimonials.Api.Data;

public enum Theme { Light, Dark, Sunset, Ocean }

/// <summary>Whether customers see an optional field, and whether they must fill it in.</summary>
public enum FieldSetting { Off, Optional, Required }

public interface ITimestamped
{
    DateTime CreatedAt { get; set; }
    DateTime UpdatedAt { get; set; }
}

public class Space : ITimestamped
{
    public int Id { get; set; }
    public required string OwnerId { get; set; }
    public required string Slug { get; set; }
    public required string Title { get; set; }
    public string? Subtitle { get; set; }
    public required string Ask { get; set; }
    public Theme Theme { get; set; }
    public bool CollectRating { get; set; }
    public FieldSetting JobTitleField { get; set; }
    public FieldSetting CompanyField { get; set; }
    public FieldSetting SocialLinkField { get; set; }
    public FieldSetting PhotoField { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
