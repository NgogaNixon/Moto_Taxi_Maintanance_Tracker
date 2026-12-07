
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MotoCare.Api.Migrations
{
    public partial class Member2_MotorcyclesGarages : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Garages",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Location = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Garages", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Motorcycles_PlateNumber",
                table: "Motorcycles",
                column: "PlateNumber",
                unique: true);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Motorcycles_PlateNumber",
                table: "Motorcycles");

            migrationBuilder.DropTable(
                name: "Garages");
        }
    }
}
