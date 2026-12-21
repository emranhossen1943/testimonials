using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Testimonials.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddEmbedWidgets : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "EmbedWidgets",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SpaceId = table.Column<int>(type: "int", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    Layout = table.Column<string>(type: "varchar(20)", unicode: false, maxLength: 20, nullable: false),
                    DarkMode = table.Column<bool>(type: "bit", nullable: false),
                    Animation = table.Column<string>(type: "varchar(20)", unicode: false, maxLength: 20, nullable: false),
                    BackgroundColor = table.Column<string>(type: "char(7)", unicode: false, fixedLength: true, maxLength: 7, nullable: false),
                    ShowRating = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EmbedWidgets", x => x.Id);
                    table.ForeignKey(
                        name: "FK_EmbedWidgets_Spaces_SpaceId",
                        column: x => x.SpaceId,
                        principalTable: "Spaces",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_EmbedWidgets_SpaceId",
                table: "EmbedWidgets",
                column: "SpaceId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "EmbedWidgets");
        }
    }
}
